"""
models.py
MongoDB doesn't force documents into a fixed shape (unlike SQL tables),
so these helper functions exist to keep every document we create
consistent, and to convert MongoDB documents into something safe to
send back as JSON.
"""

from datetime import datetime


def serialize_doc(doc):
    """
    MongoDB's unique ID field (_id) and date fields aren't directly
    JSON-friendly. This converts them into plain strings so jsonify()
    can send them to the frontend without errors.
    """
    if not doc:
        return None
    doc = dict(doc)
    if "_id" in doc:
        doc["_id"] = str(doc["_id"])
    if isinstance(doc.get("timestamp"), datetime):
        doc["timestamp"] = doc["timestamp"].isoformat() + "Z"
    if isinstance(doc.get("created_at"), datetime):
        doc["created_at"] = doc["created_at"].isoformat() + "Z"
    return doc


def build_attack_record(ip_address, username, password, service="http",
                         port=80, user_agent=None, geolocation=None):
    """Creates one standardized 'attack attempt' document."""
    return {
        "ip_address": ip_address,
        "username": username,
        "password": password,
        "service": service,     # e.g. "ssh" or "http"
        "port": port,
        "user_agent": user_agent,
        "geolocation": geolocation or {},
        "timestamp": datetime.utcnow(),
    }


def build_alert_record(alert_type, ip_address, message, severity="medium"):
    """Creates one standardized 'alert' document."""
    return {
        "alert_type": alert_type,
        "ip_address": ip_address,
        "message": message,
        "severity": severity,
        "acknowledged": False,
        "created_at": datetime.utcnow(),
    }


def build_admin_record(username, password_hash):
    """Creates one standardized admin-account document."""
    return {
        "username": username,
        "password_hash": password_hash,
        "created_at": datetime.utcnow(),
    }
