import lightgbm as lgb
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report
import joblib

def train_lightgbm():
    print("[*] Simulating Network Flow Data...")
    # Features: [flow_duration, total_packets, total_bytes, dst_port]
    
    # 1. Simulate Benign Traffic (e.g., normal HTTPS browsing)
    # Longer duration, moderate packets/bytes, destination port 443
    benign = np.random.normal(loc=[10.0, 50, 5000, 443], scale=[2.0, 10, 1000, 0], size=(8000, 4))
    y_benign = np.zeros(8000)

    # 2. Simulate Malicious Traffic (e.g., Port Scan / Flood)
    # Very short duration, massive packet count, unusual or SSH (22) ports
    malicious = np.random.normal(loc=[0.5, 500, 20000, 22], scale=[0.1, 100, 5000, 0], size=(2000, 4))
    y_malicious = np.ones(2000)

    # Combine datasets
    X = np.vstack([benign, malicious])
    y = np.concatenate([y_benign, y_malicious])

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    print("[*] Training LightGBM Classifier...")
    clf = lgb.LGBMClassifier(n_estimators=100, learning_rate=0.1, random_state=42, verbose=-1)
    clf.fit(X_train, y_train)

    print("[*] Evaluating Model...")
    preds = clf.predict(X_test)
    print(classification_report(y_test, preds, target_names=["Benign", "Malicious"]))

    # Save the trained model to disk
    model_path = "lightgbm_nids.pkl"
    joblib.dump(clf, model_path)
    print(f"[*] Model successfully saved to models/{model_path}")

if __name__ == "__main__":
    train_lightgbm()