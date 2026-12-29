"""Phase 1 API blueprint.

Endpoints cover the complete paperless Phase 1 loop:
  registration -> OPD visit -> orders -> pharmacy dispensing ->
  billing -> admission/discharge -> discharge summary ->
  automatic OPD / IPD registers.
"""
from flask import Blueprint, jsonify, request
from database import get_conn

api = Blueprint("api", __name__, url_prefix="/api")


def _row(row):
    return {k: row[k] for k in row.keys()} if row else None


def _rows(rows):
    return [_row(r) for r in rows]


def _next_mrn(conn):
    last = conn.execute("SELECT MAX(id) AS m FROM patients").fetchone()["m"] or 0
    return "MRN-%05d" % (last + 1)


# ---------------------------------------------------------------- patients
@api.route("/patients", methods=["GET"])
def list_patients():
    q = request.args.get("q", "").strip()
    conn = get_conn()
    try:
        if q:
            like = "%" + q + "%"
            rows = conn.execute(
                "SELECT * FROM patients WHERE name LIKE ? OR mrn LIKE ? OR phone LIKE ? "
                "ORDER BY id DESC LIMIT 100",
                (like, like, like),
            ).fetchall()
        else:
            rows = conn.execute("SELECT * FROM patients ORDER BY id DESC LIMIT 100").fetchall()
        return jsonify(_rows(rows))
    finally:
        conn.close()


@api.route("/patients", methods=["POST"])
def create_patient():
    data = request.get_json(force=True)
    conn = get_conn()
    try:
        mrn = data.get("mrn") or _next_mrn(conn)
        cur = conn.execute(
            "INSERT INTO patients (mrn, name, gender, dob, phone, address) VALUES (?,?,?,?,?,?)",
            (mrn, data.get("name", ""), data.get("gender", ""), data.get("dob", ""),
             data.get("phone", ""), data.get("address", "")),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM patients WHERE id=?", (cur.lastrowid,)).fetchone()
        return jsonify(_row(row)), 201
    finally:
        conn.close()


@api.route("/patients/<int:pid>", methods=["GET"])
def get_patient(pid):
    conn = get_conn()
    try:
        row = conn.execute("SELECT * FROM patients WHERE id=?", (pid,)).fetchone()
        if not row:
            return jsonify({"error": "not found"}), 404
        visits = conn.execute(
            "SELECT * FROM visits WHERE patient_id=? ORDER BY id DESC", (pid,)
        ).fetchall()
        return jsonify({"patient": _row(row), "visits": _rows(visits)})
    finally:
        conn.close()


# ---------------------------------------------------------------- visits (OPD/IPD)
@api.route("/visits", methods=["POST"])
def create_visit():
    data = request.get_json(force=True)
    conn = get_conn()
    try:
        cur = conn.execute(
            "INSERT INTO visits (patient_id, visit_type, doctor, department, diagnosis, notes) "
            "VALUES (?,?,?,?,?,?)",
            (data.get("patient_id"), data.get("visit_type", "OPD"), data.get("doctor", ""),
             data.get("department", ""), data.get("diagnosis", ""), data.get("notes", "")),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM visits WHERE id=?", (cur.lastrowid,)).fetchone()
        return jsonify(_row(row)), 201
    finally:
        conn.close()


@api.route("/visits/<int:vid>/orders", methods=["POST"])
def add_order(vid):
    data = request.get_json(force=True)
    conn = get_conn()
    try:
        cur = conn.execute(
            "INSERT INTO orders (visit_id, item_type, item_name, dosage, notes) VALUES (?,?,?,?,?)",
            (vid, data.get("item_type", "medicine"), data.get("item_name", ""),
             data.get("dosage", ""), data.get("notes", "")),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM orders WHERE id=?", (cur.lastrowid,)).fetchone()
        return jsonify(_row(row)), 201
    finally:
        conn.close()


@api.route("/visits/<int:vid>/orders", methods=["GET"])
def list_orders(vid):
    conn = get_conn()
    try:
        rows = conn.execute("SELECT * FROM orders WHERE visit_id=? ORDER BY id", (vid,)).fetchall()
        return jsonify(_rows(rows))
    finally:
        conn.close()


# ---------------------------------------------------------------- pharmacy
@api.route("/pharmacy/items", methods=["GET"])
def list_pharmacy():
    conn = get_conn()
    try:
        rows = conn.execute("SELECT * FROM pharmacy_items ORDER BY name").fetchall()
        return jsonify(_rows(rows))
    finally:
        conn.close()


@api.route("/pharmacy/items", methods=["POST"])
def add_pharmacy_item():
    data = request.get_json(force=True)
    conn = get_conn()
    try:
        cur = conn.execute(
            "INSERT INTO pharmacy_items (name, batch, expiry, stock_qty, unit_price) VALUES (?,?,?,?,?)",
            (data.get("name", ""), data.get("batch", ""), data.get("expiry", ""),
             int(data.get("stock_qty", 0)), float(data.get("unit_price", 0))),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM pharmacy_items WHERE id=?", (cur.lastrowid,)).fetchone()
        return jsonify(_row(row)), 201
    finally:
        conn.close()


@api.route("/pharmacy/dispense", methods=["POST"])
def dispense():
    """Dispense medicine for an order; decrements stock."""
    data = request.get_json(force=True)
    conn = get_conn()
    try:
        item = conn.execute(
            "SELECT * FROM pharmacy_items WHERE id=?", (data.get("item_id"),)
        ).fetchone()
        if not item:
            return jsonify({"error": "item not found"}), 404
        qty = int(data.get("qty", 0))
        if item["stock_qty"] < qty:
            return jsonify({"error": "insufficient stock"}), 400
        conn.execute(
            "INSERT INTO pharmacy_dispensing (order_id, item_id, qty) VALUES (?,?,?)",
            (data.get("order_id"), data.get("item_id"), qty),
        )
        conn.execute(
            "UPDATE pharmacy_items SET stock_qty = stock_qty - ? WHERE id=?",
            (qty, data.get("item_id")),
        )
        conn.commit()
        return jsonify({"ok": True, "remaining_stock": item["stock_qty"] - qty}), 200
    finally:
        conn.close()


# ---------------------------------------------------------------- admission / discharge
@api.route("/admissions", methods=["POST"])
def admit():
    data = request.get_json(force=True)
    conn = get_conn()
    try:
        cur = conn.execute(
            "INSERT INTO admissions (visit_id, ward, bed) VALUES (?,?,?)",
            (data.get("visit_id"), data.get("ward", ""), data.get("bed", "")),
        )
        conn.execute("UPDATE visits SET visit_type='IPD' WHERE id=?", (data.get("visit_id"),))
        conn.commit()
        row = conn.execute("SELECT * FROM admissions WHERE id=?", (cur.lastrowid,)).fetchone()
        return jsonify(_row(row)), 201
    finally:
        conn.close()


@api.route("/admissions/<int:aid>/discharge", methods=["POST"])
def discharge(aid):
    data = request.get_json(force=True)
    conn = get_conn()
    try:
        adv = conn.execute("SELECT * FROM admissions WHERE id=?", (aid,)).fetchone()
        if not adv:
            return jsonify({"error": "not found"}), 404
        conn.execute(
            "UPDATE admissions SET status='discharged', discharged_at=datetime('now','localtime') WHERE id=?",
            (aid,),
        )
        conn.execute(
            "UPDATE visits SET status='discharged' WHERE id=?", (adv["visit_id"],)
        )
        if data.get("summary"):
            conn.execute(
                "INSERT INTO discharge_summaries (visit_id, summary) VALUES (?,?)",
                (adv["visit_id"], data.get("summary")),
            )
        conn.commit()
        return jsonify({"ok": True}), 200
    finally:
        conn.close()


@api.route("/admissions", methods=["GET"])
def list_admissions():
    conn = get_conn()
    try:
        rows = conn.execute(
            "SELECT a.*, v.patient_id, p.name AS patient_name, p.mrn "
            "FROM admissions a JOIN visits v ON a.visit_id=v.id "
            "JOIN patients p ON v.patient_id=p.id ORDER BY a.id DESC"
        ).fetchall()
        return jsonify(_rows(rows))
    finally:
        conn.close()


# ---------------------------------------------------------------- billing
@api.route("/bills", methods=["POST"])
def create_bill():
    data = request.get_json(force=True)
    conn = get_conn()
    try:
        cur = conn.execute(
            "INSERT INTO bills (visit_id, patient_id, total, paid, status) VALUES (?,?,?,?,?)",
            (data.get("visit_id"), data.get("patient_id"),
             float(data.get("total", 0)), float(data.get("paid", 0)), data.get("status", "unpaid")),
        )
        bill_id = cur.lastrowid
        for item in data.get("items", []):
            conn.execute(
                "INSERT INTO bill_items (bill_id, description, amount) VALUES (?,?,?)",
                (bill_id, item.get("description", ""), float(item.get("amount", 0))),
            )
        conn.commit()
        row = conn.execute("SELECT * FROM bills WHERE id=?", (bill_id,)).fetchone()
        return jsonify(_row(row)), 201
    finally:
        conn.close()


@api.route("/bills", methods=["GET"])
def list_bills():
    conn = get_conn()
    try:
        rows = conn.execute(
            "SELECT b.*, p.name AS patient_name, p.mrn FROM bills b "
            "JOIN patients p ON b.patient_id=p.id ORDER BY b.id DESC LIMIT 100"
        ).fetchall()
        return jsonify(_rows(rows))
    finally:
        conn.close()


# ---------------------------------------------------------------- registers (automatic)
@api.route("/registers/opd", methods=["GET"])
def opd_register():
    conn = get_conn()
    try:
        rows = conn.execute(
            "SELECT v.id, v.created_at, p.mrn, p.name, v.doctor, v.department, v.diagnosis, v.status "
            "FROM visits v JOIN patients p ON v.patient_id=p.id "
            "WHERE v.visit_type='OPD' ORDER BY v.id DESC"
        ).fetchall()
        return jsonify(_rows(rows))
    finally:
        conn.close()


@api.route("/registers/ipd", methods=["GET"])
def ipd_register():
    conn = get_conn()
    try:
        rows = conn.execute(
            "SELECT a.id, a.admitted_at, a.discharged_at, a.ward, a.bed, a.status, "
            "p.mrn, p.name, v.doctor, v.diagnosis "
            "FROM admissions a JOIN visits v ON a.visit_id=v.id "
            "JOIN patients p ON v.patient_id=p.id ORDER BY a.id DESC"
        ).fetchall()
        return jsonify(_rows(rows))
    finally:
        conn.close()


# ---------------------------------------------------------------- dashboard stats
@api.route("/stats", methods=["GET"])
def stats():
    conn = get_conn()
    try:
        out = {}
        out["patients_total"] = conn.execute("SELECT COUNT(*) c FROM patients").fetchone()["c"]
        out["opd_today"] = conn.execute(
            "SELECT COUNT(*) c FROM visits WHERE visit_type='OPD' AND date(created_at)=date('now','localtime')"
        ).fetchone()["c"]
        out["ipd_admitted"] = conn.execute(
            "SELECT COUNT(*) c FROM admissions WHERE status='admitted'"
        ).fetchone()["c"]
        out["revenue"] = conn.execute(
            "SELECT COALESCE(SUM(paid),0) s FROM bills"
        ).fetchone()["s"]
        out["opd_week"] = conn.execute(
            "SELECT COUNT(*) c FROM visits WHERE visit_type='OPD' "
            "AND created_at >= datetime('now','localtime','-7 days')"
        ).fetchone()["c"]
        return jsonify(out)
    finally:
        conn.close()
