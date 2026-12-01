"""
routes.py
Every URL (endpoint) your frontend calls lives here, grouped in one
Blueprint ("api") that gets attached to the main app in app.py.
"""

import os
from datetime import datetime, timedelta
from functools import wraps

from flask import Blueprint, request, jsonify
from werkzeug.security import generate_password_hash, check_password_hash
import jwt

from database import attacks_collection, admins_collection, alerts_collection, settings_collection
from models import serialize_doc, build_admin_record
from honeypot import capture_web_login

api = Blueprint("api", __name__)

JWT_SECRET = os.environ.get("JWT_SECRET", "change-this-secret-in-production")
JWT_ALGO = "HS256"
JWT_EXPIRY_HOURS = 12


# ---------------------------------------------------------------------
# Auth helpers
# ---------------------------------------------------------------------

def _make_token(username):
    """Create a signed JWT token that proves 'this user logged in'."""
    payload = {
        "sub": username,
        "exp": datetime.utcnow() + timedelta(hours=JWT_EXPIRY_HOURS),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGO)


def require_auth(fn):
    """
    A decorator you put above any route that should only work for
    logged-in users. It checks for a valid token in the request's
    Authorization header before letting the real route function run.
    """
    @wraps(fn)
    def wrapper(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")
        if not auth_header.startswith("Bearer "):
            return jsonify({"error": "missing bearer token"}), 401
        token = auth_header.split(" ", 1)[1]
        try:
            jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGO])
        except jwt.ExpiredSignatureError:
            return jsonify({"error": "token expired"}), 401
        except jwt.InvalidTokenError:
            return jsonify({"error": "invalid token"}), 401
        return fn(*args, **kwargs)
    return wrapper


# ---------------------------------------------------------------------
# Admin authentication
# ---------------------------------------------------------------------

@api.route("/auth/register", methods=["POST"])
def register_admin():
    """Create the admin account. Run this once, then stop using it."""
    data = request.get_json(force=True)
    username = data.get("username")
    password = data.get("password")
    if not username or not password:
        return jsonify({"error": "username and password required"}), 400
    if admins_collection().find_one({"username": username}):
        return jsonify({"error": "admin already exists"}), 409

    # Never store the real password -- only a one-way hash of it.
    record = build_admin_record(username, generate_password_hash(password))
    admins_collection().insert_one(record)
    return jsonify({"message": "admin created"}), 201


@api.route("/auth/login", methods=["POST"])
def login_admin():
    data = request.get_json(force=True)
    username = data.get("username")
    password = data.get("password")

    admin = admins_collection().find_one({"username": username})
    if not admin or not check_password_hash(admin["password_hash"], password):
        return jsonify({"error": "invalid credentials"}), 401

    return jsonify({"token": _make_token(username)})


# ---------------------------------------------------------------------
# The honeypot bait endpoint (fake web login)
# ---------------------------------------------------------------------

@api.route("/honeypot/login", methods=["POST"])
def honeypot_login():
    """
    This is the FAKE login attackers hit. It always fails, but logs
    everything first.
    """
    data = request.form or request.get_json(silent=True) or {}
    username = data.get("username", "")
    password = data.get("password", "")
    ip_address = request.headers.get("X-Forwarded-For", request.remote_addr)
    user_agent = request.headers.get("User-Agent")

    capture_web_login(
        ip_address=ip_address,
        username=username,
        password=password,
        user_agent=user_agent,
    )

    return jsonify({"error": "invalid username or password"}), 401


# ---------------------------------------------------------------------
# Dashboard statistics
# ---------------------------------------------------------------------

@api.route("/stats/summary", methods=["GET"])
@require_auth
def stats_summary():
    coll = attacks_collection()
    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)

    total_attacks = coll.count_documents({})
    today_attacks = coll.count_documents({"timestamp": {"$gte": today_start}})
    unique_ips = len(coll.distinct("ip_address"))

    top_ips = list(coll.aggregate([
        {"$group": {"_id": "$ip_address", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": 10},
    ]))
    top_usernames = list(coll.aggregate([
        {"$group": {"_id": "$username", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": 10},
    ]))
    top_passwords = list(coll.aggregate([
        {"$group": {"_id": "$password", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": 10},
    ]))
    by_service = list(coll.aggregate([
        {"$group": {"_id": "$service", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
    ]))

    return jsonify({
        "total_attacks": total_attacks,
        "today_attacks": today_attacks,
        "unique_ips": unique_ips,
        "top_ips": [{"ip": r["_id"], "count": r["count"]} for r in top_ips],
        "top_usernames": [{"username": r["_id"], "count": r["count"]} for r in top_usernames],
        "top_passwords": [{"password": r["_id"], "count": r["count"]} for r in top_passwords],
        "by_service": [{"service": r["_id"], "count": r["count"]} for r in by_service],
    })


@api.route("/stats/timeline", methods=["GET"])
@require_auth
def stats_timeline():
    days = int(request.args.get("days", 14))
    start = datetime.utcnow() - timedelta(days=days)

    pipeline = [
        {"$match": {"timestamp": {"$gte": start}}},
        {"$group": {
            "_id": {"$dateToString": {"format": "%Y-%m-%d", "date": "$timestamp"}},
            "count": {"$sum": 1},
        }},
        {"$sort": {"_id": 1}},
    ]
    results = list(attacks_collection().aggregate(pipeline))
    return jsonify([{"date": r["_id"], "count": r["count"]} for r in results])


@api.route("/attacks/recent", methods=["GET"])
@require_auth
def recent_attacks():
    limit = int(request.args.get("limit", 20))
    docs = attacks_collection().find().sort("timestamp", -1).limit(limit)
    return jsonify([serialize_doc(d) for d in docs])


# ---------------------------------------------------------------------
# Search / filter logs
# ---------------------------------------------------------------------

@api.route("/attacks/search", methods=["GET"])
@require_auth
def search_attacks():
    query = {}
    ip = request.args.get("ip")
    username = request.args.get("username")
    page = int(request.args.get("page", 1))
    page_size = min(int(request.args.get("page_size", 25)), 200)

    if ip:
        query["ip_address"] = ip
    if username:
        query["username"] = username

    total = attacks_collection().count_documents(query)
    docs = (
        attacks_collection()
        .find(query)
        .sort("timestamp", -1)
        .skip((page - 1) * page_size)
        .limit(page_size)
    )

    return jsonify({
        "total": total,
        "page": page,
        "page_size": page_size,
        "results": [serialize_doc(d) for d in docs],
    })


# ---------------------------------------------------------------------
# Alerts
# ---------------------------------------------------------------------

@api.route("/alerts", methods=["GET"])
@require_auth
def list_alerts():
    docs = alerts_collection().find().sort("created_at", -1).limit(100)
    return jsonify([serialize_doc(d) for d in docs])


# ---------------------------------------------------------------------
# Health check (no auth needed -- used to confirm the server is alive)
# ---------------------------------------------------------------------

@api.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"})
