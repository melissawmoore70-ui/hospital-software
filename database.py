"""Database layer: SQLite connection + schema initialisation.

Offline-first: the database is a local file, so the system keeps working
through power and network outages. Cloud is a backup, never a dependency.
"""
import os
import sqlite3

DB_PATH = os.environ.get("HMS_DB", os.path.join(os.path.dirname(__file__), "hms.db"))


def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


SCHEMA = """
CREATE TABLE IF NOT EXISTS patients (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    mrn         TEXT UNIQUE NOT NULL,           -- medical record number
    name        TEXT NOT NULL,
    gender      TEXT,
    dob         TEXT,
    phone       TEXT,
    address     TEXT,
    created_at  TEXT DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS visits (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_id  INTEGER NOT NULL REFERENCES patients(id),
    visit_type  TEXT NOT NULL CHECK (visit_type IN ('OPD','IPD')),
    doctor      TEXT,
    department  TEXT,
    status      TEXT DEFAULT 'open' CHECK (status IN ('open','closed','discharged')),
    diagnosis  TEXT,
    notes       TEXT,
    created_at  TEXT DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS orders (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    visit_id    INTEGER NOT NULL REFERENCES visits(id),
    item_type   TEXT NOT NULL CHECK (item_type IN ('medicine','lab','radiology')),
    item_name   TEXT NOT NULL,
    dosage      TEXT,
    notes       TEXT,
    created_at  TEXT DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS pharmacy_items (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL,
    batch       TEXT,
    expiry      TEXT,
    stock_qty   INTEGER DEFAULT 0,
    unit_price  REAL DEFAULT 0,
    created_at  TEXT DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS pharmacy_dispensing (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id      INTEGER NOT NULL REFERENCES orders(id),
    item_id       INTEGER NOT NULL REFERENCES pharmacy_items(id),
    qty           INTEGER NOT NULL,
    dispensed_at  TEXT DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS admissions (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    visit_id      INTEGER NOT NULL REFERENCES visits(id),
    ward          TEXT,
    bed           TEXT,
    admitted_at   TEXT DEFAULT (datetime('now','localtime')),
    discharged_at TEXT,
    status        TEXT DEFAULT 'admitted' CHECK (status IN ('admitted','discharged'))
);

CREATE TABLE IF NOT EXISTS discharge_summaries (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    visit_id    INTEGER NOT NULL REFERENCES visits(id),
    summary     TEXT,
    discharged_at TEXT DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS bills (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    visit_id    INTEGER NOT NULL REFERENCES visits(id),
    patient_id  INTEGER NOT NULL REFERENCES patients(id),
    total       REAL DEFAULT 0,
    paid        REAL DEFAULT 0,
    status      TEXT DEFAULT 'unpaid' CHECK (status IN ('unpaid','paid','partial')),
    created_at  TEXT DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS bill_items (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    bill_id     INTEGER NOT NULL REFERENCES bills(id),
    description TEXT,
    amount      REAL
);
"""


def init_db():
    conn = get_conn()
    try:
        conn.executescript(SCHEMA)
        conn.commit()
    finally:
        conn.close()
