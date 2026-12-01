"""
logger.py
Every captured login attempt passes through log_attack(), which:
  1. Saves it to MongoDB
  2. Checks if this IP has made too many attempts recently (brute-force
     detection) and raises an alert if so
"""

from datetime import datetime, timedelta

from database import attacks_collection, alerts_collection
from models import build_attack_record, build_alert_record

# If an IP makes this many attempts within the time window below,
# we raise a "repeated login attempts" alert.
REPEATED_ATTEMPT_THRESHOLD = 5
REPEATED_ATTEMPT_WINDOW_MIN = 10


def log_attack(ip_address, username, password, service="http", port=80,
                user_agent=None, geolocation=None):
    """Store one attack attempt and run the alert check. Returns its new ID."""
    record = build_attack_record(
        ip_address=ip_address,
        username=username,
        password=password,
        service=service,
        port=port,
        user_agent=user_agent,
        geolocation=geolocation,
    )
    result = attacks_collection().insert_one(record)

    _check_repeated_attempts(ip_address)

    return str(result.inserted_id)


def _check_repeated_attempts(ip_address):
    """Count this IP's attempts in the last N minutes; alert if too many."""
    window_start = datetime.utcnow() - timedelta(minutes=REPEATED_ATTEMPT_WINDOW_MIN)

    count = attacks_collection().count_documents({
        "ip_address": ip_address,
        "timestamp": {"$gte": window_start},
    })

    if count >= REPEATED_ATTEMPT_THRESHOLD:
        # Don't spam a new alert every single time once already over
        # threshold within the same window -- only raise one.
        already_alerted = alerts_collection().find_one({
            "ip_address": ip_address,
            "alert_type": "repeated_login_attempts",
            "created_at": {"$gte": window_start},
        })
        if not already_alerted:
            alert = build_alert_record(
                alert_type="repeated_login_attempts",
                ip_address=ip_address,
                message=f"{count} login attempts from {ip_address} in "
                        f"{REPEATED_ATTEMPT_WINDOW_MIN} minutes",
                severity="high" if count >= REPEATED_ATTEMPT_THRESHOLD * 2 else "medium",
            )
            alerts_collection().insert_one(alert)
