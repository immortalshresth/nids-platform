import pyshark
import time
import polars as pl
import joblib
import os
import requests
import warnings

warnings.filterwarnings('ignore')

INTERFACE = 'Wi-Fi'
BATCH_SIZE = 50
API_URL = "http://127.0.0.1:8000/api/alerts"

# Load the trained LightGBM model
MODEL_PATH = os.path.join(os.path.dirname(__file__), "..", "models", "lightgbm_nids.pkl")
print(f"[*] Loading ML Model from: {MODEL_PATH}")
clf = joblib.load(MODEL_PATH)

def get_flow_key(features):
    ips = sorted([features['src_ip'], features['dst_ip']])
    ports = sorted([str(features['src_port']), str(features['dst_port'])])
    return f"{ips[0]}:{ports[0]}-{ips[1]}:{ports[1]}-{features['protocol']}"

def extract_flow_features(packet):
    try:
        if hasattr(packet, 'ip'):
            protocol = getattr(packet, 'transport_layer', 'UNKNOWN')
            src_port, dst_port = 0, 0
            if protocol in ['TCP', 'UDP']:
                layer = getattr(packet, protocol.lower())
                src_port = int(getattr(layer, 'srcport', 0))
                dst_port = int(getattr(layer, 'dstport', 0))

            return {
                "timestamp": time.time(),
                "src_ip": packet.ip.src,
                "dst_ip": packet.ip.dst,
                "src_port": src_port,
                "dst_port": dst_port,
                "protocol": protocol,
                "packet_length": int(packet.length)
            }
    except AttributeError:
        pass
    return None

def start_capture(interface):
    print(f"[*] Starting Real-Time ML Intrusion Detection on {interface}...")
    capture = pyshark.LiveCapture(interface=interface, bpf_filter='ip')
    
    active_flows = {}
    packet_count = 0
    
    try:
        for packet in capture.sniff_continuously():
            features = extract_flow_features(packet)
            if not features:
                continue
                
            flow_key = get_flow_key(features)
            
            if flow_key not in active_flows:
                active_flows[flow_key] = {
                    "flow_key": flow_key,
                    "src_ip": features['src_ip'],
                    "dst_ip": features['dst_ip'],
                    "dst_port": features['dst_port'],
                    "protocol": features['protocol'],
                    "start_time": features['timestamp'],
                    "last_seen": features['timestamp'],
                    "total_packets": 1,
                    "total_bytes": features['packet_length']
                }
            else:
                active_flows[flow_key]["total_packets"] += 1
                active_flows[flow_key]["total_bytes"] += features['packet_length']
                active_flows[flow_key]["last_seen"] = features['timestamp']
            
            packet_count += 1
            
            if packet_count >= BATCH_SIZE:
                for flow in active_flows.values():
                    flow["flow_duration"] = max((flow["last_seen"] - flow["start_time"]) * 1000, 0.1)
                
                df = pl.DataFrame(list(active_flows.values()))
                
                X_live = df.select(["flow_duration", "total_packets", "total_bytes", "dst_port"]).to_numpy()
                predictions = clf.predict(X_live)
                df = df.with_columns(pl.Series(name="prediction", values=predictions))
                
                malicious_flows = df.filter(pl.col("prediction") == 1.0)
                
                print(f"\n[*] Processed Batch: {len(df)} unique flows.")
                if len(malicious_flows) > 0:
                    print(f"\033[91m[!!!] INTRUSION DETECTED: {len(malicious_flows)} malicious flows flagged!\033[0m")
                    
                    # Prepare payload for FastAPI
                    alerts_payload = []
                    for row in malicious_flows.iter_rows(named=True):
                        alerts_payload.append({
                            "src_ip": row["src_ip"],
                            "dst_ip": row["dst_ip"],
                            "dst_port": row["dst_port"],
                            "protocol": row["protocol"],
                            "flow_duration": row["flow_duration"],
                            "total_packets": row["total_packets"],
                            "total_bytes": row["total_bytes"],
                            "timestamp": time.time()
                        })
                    
                    # Send to backend
                    try:
                        response = requests.post(API_URL, json={"alerts": alerts_payload})
                        if response.status_code == 200:
                            print(f"\033[92m[+] Successfully sent {len(alerts_payload)} alerts to backend.\033[0m")
                        else:
                            print(f"\033[93m[-] Backend responded with status {response.status_code}\033[0m")
                    except requests.exceptions.ConnectionError:
                        print("\033[91m[-] Connection error: Could not reach FastAPI backend. Is it running?\033[0m")
                        
                else:
                    print("\033[92m[+] All traffic benign.\033[0m")
                
                active_flows.clear()
                packet_count = 0
                
    except KeyboardInterrupt:
        print("\n[*] Capture stopped.")

if __name__ == "__main__":
    start_capture(INTERFACE)