"""
app.py
The entry point -- this is the file you run (`python app.py`) to
start the whole backend.
"""

import os
from flask import Flask
from flask_cors import CORS

from routes import api


def create_app():
    app = Flask(__name__)

    # Allows your React frontend (different port) to call this API
    # without the browser blocking it for security reasons (CORS).
    CORS(app, resources={r"/api/*": {"origins": "*"}})

    # Every route in routes.py is now accessible under /api/...
    # e.g. the "/auth/login" route becomes "/api/auth/login"
    app.register_blueprint(api, url_prefix="/api")

    return app


app = create_app()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=True)
