from fastapi import FastAPI
from pydantic import BaseModel
from typing import List
from fastapi.middleware.cors import CORSMiddleware
import sqlite3
import time
import os

app = FastAPI(title="NIDS Backend API")


# Add this block to allow the React frontend to communicate with FastAPI
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins for local development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
# Define the DB path relative to the backend folder
DB_PATH = os.path.join(os.path.dirname(__file__), "detections.db")

# Pydantic models for data validation
class FlowAlert(BaseModel):
    src_ip: str
    dst_ip: str
    dst_port: int
    protocol: str
    flow_duration: float
    total_packets: int
    total_bytes: int
    timestamp: float

class AlertPayload(BaseModel):
    alerts: List[FlowAlert]

def init_db():
    """Creates the SQLite database and alerts table if they don't exist."""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS alerts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            src_ip TEXT,
            dst_ip TEXT,
            dst_port INTEGER,
            protocol TEXT,
            flow_duration REAL,
            total_packets INTEGER,
            total_bytes INTEGER,
            timestamp REAL
        )
    ''')
    conn.commit()
    conn.close()

# Initialize DB on startup
init_db()

@app.post("/api/alerts")
async def receive_alerts(payload: AlertPayload):
    """Endpoint for the capture engine to send malicious flows."""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    for alert in payload.alerts:
        cursor.execute('''
            INSERT INTO alerts (src_ip, dst_ip, dst_port, protocol, flow_duration, total_packets, total_bytes, timestamp)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ''', (alert.src_ip, alert.dst_ip, alert.dst_port, alert.protocol, 
              alert.flow_duration, alert.total_packets, alert.total_bytes, alert.timestamp))
    
    conn.commit()
    conn.close()
    print(f"[*] Logged {len(payload.alerts)} new alerts to database.")
    return {"status": "success", "inserted": len(payload.alerts)}

@app.get("/api/alerts")
async def get_alerts():
    """Endpoint for the React/Next.js frontend to fetch the latest alerts."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row  # Return rows as dictionaries
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM alerts ORDER BY timestamp DESC LIMIT 100")
    rows = cursor.fetchall()
    conn.close()
    
    return {"alerts": [dict(row) for row in rows]}