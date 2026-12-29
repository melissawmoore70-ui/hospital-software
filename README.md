# MediCare HMS — Hospital Information System

A paperless hospital information system. The goal: when a patient walks in,
everything from registration to the final discharge slip happens in the system.
Paper survives only where the law requires a physical register.

This repository ships **Phase 1**, the complete pilot loop:

**Registration → OPD → Orders → Pharmacy → Billing → Admission → Discharge → Automatic Registers**

## Phase 1 modules (all workable)

| Module | What it does |
|---|---|
| **Patients** | Register patients with auto-generated MRN; search by name/MRN/phone; view visit history |
| **OPD** | Start an OPD visit for a patient; record doctor, department, diagnosis; add medicine/lab/radiology orders |
| **Pharmacy** | Manage medicine stock (name, batch, expiry, qty, price); dispense against an order and auto-decrement stock |
| **Billing** | Create bills per visit with line items, total, paid amount and status |
| **Admissions** | Convert an OPD visit to an IPD admission (ward, bed); discharge with a discharge summary |
| **Registers** | Automatic OPD register and IPD register — generated as a side effect of normal work, ready to print |
| **Dashboard** | Live KPIs: patients, OPD today, IPD admitted, revenue; patient flow chart; current admissions |

## Running the system

Requires Python 3 and Flask.

```
pip install flask
python3 app.py
```

Then open **http://localhost:8000**.

The database is a local SQLite file (`hms.db`) — offline-first, so the system
keeps working through power and network outages. It is created automatically
on first run.

## Architecture

Modular monolith, offline-first, small-team maintainable.

```
hospital-software/
├── app.py            # Flask entry point; serves frontend + API
├── api.py            # Phase 1 API blueprint (all endpoints)
├── database.py       # SQLite schema + connection
├── hms.db            # auto-created SQLite database
├── index.html        # SPA shell
├── css/style.css     # Light professional theme + animations
├── js/app.js         # Router + module views
├── assets/logo.svg
└── README.md
```

**Data model:** `patients`, `visits` (OPD/IPD), `orders`, `pharmacy_items`,
`pharmacy_dispensing`, `admissions`, `discharge_summaries`, `bills`,
`bill_items`. Registers are derived views over `visits` and `admissions`,
so they are always current and require no manual bookkeeping.

**Design rules:** exact decimal money handling, auditable timestamps on every
record, role-ready schema, and a data model that can grow into the later
Phase 2 / Phase 3 modules without a rewrite.

## Roadmap

- **Phase 1 (this):** registration, OPD, pharmacy, billing, discharge summary, OPD + IPD registers.
- **Phase 2:** full IPD/ward management, laboratory, operation theatre, remaining departmental registers.
- **Phase 3:** finance/general ledger, HR/payroll, patient portal, appointments, dashboards.
