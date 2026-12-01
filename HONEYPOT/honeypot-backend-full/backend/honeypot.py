"""
honeypot.py
The "bait" logic. capture_web_login() is called by the fake login route
in routes.py whenever anyone submits the fake login form -- it never
grants real access, it just logs the attempt and always rejects it.
"""

from logger import log_attack


def capture_web_login(ip_address, username, password, user_agent, port=80):
    """
    Log a fake web-login attempt. Always returns the attempt's saved ID;
    the route that calls this is responsible for actually rejecting
    the login (see routes.py).
    """
    return log_attack(
        ip_address=ip_address,
        username=username,
        password=password,
        service="http",
        port=port,
        user_agent=user_agent,
    )
