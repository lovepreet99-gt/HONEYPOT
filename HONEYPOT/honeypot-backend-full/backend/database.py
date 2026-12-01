"""
database.py
Handles the MongoDB connection and gives the rest of the app easy
access to each collection (table) it needs.
"""

import os
from pymongo import MongoClient, ASCENDING, DESCENDING

# MONGO_URI tells Python where to find MongoDB.
# When running via docker-compose, "mongodb" is the service name
# Docker Compose creates for the database container (containers can
# reach each other by service name on the same Compose network).
MONGO_URI = os.environ.get("MONGO_URI", "mongodb://localhost:27017/")
DB_NAME = os.environ.get("DB_NAME", "honeypot_monitor")

_client = None
_db = None


def get_db():
    """Return a single shared database connection (created once, reused)."""
    global _client, _db
    if _db is None:
        _client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=5000)
        _db = _client[DB_NAME]
        _ensure_indexes(_db)
    return _db


def _ensure_indexes(db):
    """
    Indexes make searching/filtering fast. Without them, MongoDB has to
    scan every single document every time you search — fine with 10
    records, painfully slow with 100,000.
    """
    attacks = db.attacks
    attacks.create_index([("timestamp", DESCENDING)])
    attacks.create_index([("ip_address", ASCENDING)])
    attacks.create_index([("username", ASCENDING)])

    admins = db.admins
    admins.create_index([("username", ASCENDING)], unique=True)

    alerts = db.alerts
    alerts.create_index([("created_at", DESCENDING)])


def attacks_collection():
    return get_db().attacks


def admins_collection():
    return get_db().admins


def alerts_collection():
    return get_db().alerts


def settings_collection():
    return get_db().settings
