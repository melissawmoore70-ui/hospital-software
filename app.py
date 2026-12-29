"""Hospital Information System — Phase 1.

A paperless hospital information system. Phase 1 covers the complete loop:
registration, OPD, pharmacy, billing, admission/discharge, discharge
summary, and automatic OPD / IPD registers.

Run:
    python3 app.py
Then open http://localhost:8000
"""
import os
from flask import Flask, send_from_directory
from database import init_db
from api import api

app = Flask(__name__, static_folder="static", static_url_path="/static")
app.register_blueprint(api)

BASE = os.path.dirname(os.path.abspath(__file__))


@app.route("/")
def index():
    return send_from_directory(BASE, "index.html")


@app.route("/<path:path>")
def files(path):
    # Serve the dashboard's own assets (css, js, assets) from repo root.
    full = os.path.join(BASE, path)
    if os.path.isfile(full):
        return send_from_directory(BASE, path)
    return index()


if __name__ == "__main__":
    init_db()
    app.run(host="0.0.0.0", port=8000, debug=False)
