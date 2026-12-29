/* ============================================================
   MediCare HMS — Phase 1 frontend
   Router + module views for the paperless loop:
   Dashboard, Patients, OPD, Pharmacy, Billing, Admissions, Registers
   ============================================================ */
(function () {
  "use strict";

  document.body.classList.add("js-anim");

  var API = ""; // same origin
  var content = document.getElementById("content");
  var pageTitle = document.getElementById("pageTitle");
  var nav = document.getElementById("nav");
  var toastEl = document.getElementById("toast");
  var toastTimer = null;

  var MODULES = [
    { id: "encounter", label: "Encounter", icon: icClinic },
    { id: "dashboard", label: "Dashboard", icon: icGrid },
    { id: "patients", label: "Patients", icon: icUser },
    { id: "pharmacy", label: "Pharmacy", icon: icPill },
    { id: "billing", label: "Billing", icon: icBill },
    { id: "admissions", label: "Admissions", icon: icBed },
    { id: "registers", label: "Registers", icon: icRegister }
  ];

  /* ---------- icons ---------- */
  function svg(paths) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
           'stroke-linecap="round" stroke-linejoin="round">' + paths + '</svg>';
  }
  function icGrid()  { return svg('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'); }
  function icUser()  { return svg('<circle cx="9" cy="8" r="3.4"/><path d="M3 20c.8-3.2 3-5 6-5s5.2 1.8 6 5"/><path d="M16 4.7a3.4 3.4 0 0 1 0 6.7"/><path d="M18.2 15.5c1.9.8 3 2.3 3.5 4.5"/>'); }
  function icClinic(){ return svg('<path d="M3 18V7"/><path d="M3 12h18v6"/><path d="M3 15.5h18"/><path d="M21 12V9.5A2.5 2.5 0 0 0 18.5 7H13v5"/>'); }
  function icPill()  { return svg('<path d="M10.6 2.9 20.7 13a5.1 5.1 0 0 1-7.2 7.2L3.4 10.1a5.1 5.1 0 0 1 7.2-7.2z"/><path d="M8.6 8.6l6.8 6.8"/>'); }
  function icBill()  { return svg('<path d="M5 3h14v18l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4-2 1.4L5 21z"/><path d="M9 8h6"/><path d="M9 12h6"/>'); }
  function icBed()   { return svg('<path d="M3 18V7"/><path d="M3 12h18v6"/><path d="M3 15.5h18"/><path d="M21 12V9.5A2.5 2.5 0 0 0 18.5 7H13v5"/>'); }
  function icRegister(){return svg('<path d="M5 3h14v18l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4-2 1.4L5 21z"/><path d="M8 8h6"/><path d="M8 12h6"/><path d="M8 16h4"/>'); }

  /* ---------- helpers ---------- */
  function h(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function toast(msg, kind) {
    toastEl.textContent = msg;
    toastEl.className = "toast show " + (kind || "ok");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.className = "toast"; }, 2600);
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function money(n) { return "PKR " + (Number(n) || 0).toLocaleString(); }
  function getJSON(url) {
    return fetch(API + url).then(function (r) { return r.json(); });
  }
  function postJSON(url, body) {
    return fetch(API + url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    }).then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); });
  }

  /* ---------- nav ---------- */
  function renderNav(active) {
    nav.innerHTML = "";
    MODULES.forEach(function (m) {
      var a = h("a", "nav-item" + (m.id === active ? " active" : ""), m.label);
      a.href = "#" + m.id;
      a.innerHTML = m.icon() + "<span>" + m.label + "</span>";
      a.addEventListener("click", function (e) {
        e.preventDefault();
        location.hash = m.id;
      });
      nav.appendChild(a);
    });
  }

  /* ---------- shared bits ---------- */
  function card(cls) { return h("div", "card " + (cls || "")); }
  function field(labelText, inputNode) {
    var f = h("div", "field");
    f.appendChild(h("label", null, labelText));
    f.appendChild(inputNode);
    return f;
  }
  function input(name, type, placeholder, cls) {
    var i = document.createElement("input");
    i.type = type || "text";
    i.name = name;
    i.placeholder = placeholder || "";
    if (cls) i.className = cls;
    return i;
  }
  function select(name, options) {
    var s = document.createElement("select");
    s.name = name;
    options.forEach(function (o) {
      var op = document.createElement("option");
      op.value = o[0]; op.textContent = o[1];
      s.appendChild(op);
    });
    return s;
  }
  function btn(text, cls, fn) {
    var b = h("button", "btn " + (cls || "btn-primary"), text);
    b.addEventListener("click", fn);
    return b;
  }

  /* ==================================================== dashboard */
  function viewDashboard() {
    content.innerHTML = "";
    var kpiGrid = h("section", "kpi-grid");
    content.appendChild(kpiGrid);

    getJSON("/api/stats").then(function (s) {
      var items = [
        { label: "Patients", value: s.patients_total, bar: "var(--accent)", soft: "var(--accent-soft)", icon: icUser },
        { label: "OPD Today", value: s.opd_today, bar: "var(--accent-2)", soft: "var(--accent-soft)", icon: icClinic },
        { label: "IPD Admitted", value: s.ipd_admitted, bar: "var(--ok)", soft: "rgba(16,185,129,0.14)", icon: icBed },
        { label: "Revenue", value: money(s.revenue), bar: "var(--warn)", soft: "rgba(245,158,11,0.14)", icon: icBill }
      ];
      items.forEach(function (it, i) {
        var c = h("article", "kpi anim");
        c.style.setProperty("--i", (i * 0.06) + "s");
        c.style.setProperty("--bar", it.bar);
        c.style.setProperty("--icon-soft", it.soft);
        var top = h("div", "kpi-top");
        var ic = h("div", "kpi-icon"); ic.innerHTML = it.icon();
        top.appendChild(h("span", "kpi-label", it.label));
        top.appendChild(ic);
        c.appendChild(top);
        c.appendChild(h("div", "kpi-value", String(it.value)));
        kpiGrid.appendChild(c);
      });
    }).catch(function () {
      kpiGrid.appendChild(h("p", "muted", "Stats unavailable — start the backend (python3 app.py)."));
    });

    var row = h("section", "grid-row row-charts");
    var flow = card("chart-card anim"); flow.style.setProperty("--i", ".15s");
    flow.appendChild(cardHead("Patient Flow", "OPD visits — last 7 days"));
    flow.appendChild(h("div", "chart-wrap", ""));
    row.appendChild(flow);

    var occ = card("occupancy-card anim"); occ.style.setProperty("--i", ".2s");
    occ.appendChild(cardHead("Admissions", "Current inpatients"));
    occ.appendChild(h("div", "occupancy-total", "")).appendChild(h("span", "big", "0")).appendChild(h("span", "muted", " admitted"));
    occ.appendChild(h("div", "ward-list", ""));
    row.appendChild(occ);
    content.appendChild(row);

    getJSON("/api/stats").then(function (s) {
      occ.querySelector(".big").textContent = s.ipd_admitted;
    });
    getJSON("/api/admissions").then(function (rows) {
      var list = occ.querySelector(".ward-list");
      var admitted = rows.filter(function (r) { return r.status === "admitted"; });
      admitted.forEach(function (a, i) {
        var w = h("div", "ward anim");
        w.style.setProperty("--i", (i * 0.08) + "s");
        var top = h("div", "ward-top");
        top.appendChild(h("span", null, a.patient_name + " — " + (a.ward || "—")));
        top.appendChild(h("span", "pct", a.bed || "—"));
        var bar = h("div", "bar");
        var fill = document.createElement("i");
        fill.style.width = "0%";
        bar.appendChild(fill);
        w.appendChild(top); w.appendChild(bar);
        list.appendChild(w);
        requestAnimationFrame(function () { requestAnimationFrame(function () { fill.style.width = "70%"; }); });
      });
      if (!admitted.length) list.appendChild(h("p", "muted", "No current admissions."));
    });

    getJSON("/api/registers/opd").then(function (rows) {
      var recent = rows.slice(0, 7);
      drawFlow(flow.querySelector(".chart-wrap"), recent);
    });
  }

  function drawFlow(host, rows) {
    var W = 720, H = 230, padL = 42, padB = 28, padT = 14, padR = 8;
    var innerW = W - padL - padR, innerH = H - padB - padT;
    var svgNS = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    var max = Math.max(10, rows.length);
    for (var g = 0; g <= 4; g++) {
      var y = padT + (innerH * g) / 4;
      var ln = document.createElementNS(svgNS, "line");
      ln.setAttribute("x1", padL); ln.setAttribute("x2", W - padR);
      ln.setAttribute("y1", y); ln.setAttribute("y2", y);
      ln.setAttribute("stroke", "rgba(100,116,139,0.16)");
      svg.appendChild(ln);
    }
    var bw = Math.min(40, innerW / Math.max(1, rows.length) - 12);
    rows.forEach(function (r, i) {
      var cx = padL + (innerW * (i + 0.5)) / rows.length;
      var hh = (innerH * 0.8) / max;
      var bar = document.createElementNS(svgNS, "rect");
      bar.setAttribute("x", cx - bw / 2); bar.setAttribute("y", padT + innerH - hh);
      bar.setAttribute("width", bw); bar.setAttribute("height", hh);
      bar.setAttribute("rx", 5); bar.setAttribute("fill", "#0ea5e9");
      bar.classList.add("grow-bar");
      bar.style.setProperty("--d", (i * 0.08 + 0.1) + "s");
      svg.appendChild(bar);
      var lab = document.createElementNS(svgNS, "text");
      lab.setAttribute("x", cx); lab.setAttribute("y", H - 10);
      lab.setAttribute("text-anchor", "middle");
      lab.setAttribute("fill", "#94a3b8"); lab.setAttribute("font-size", "11");
      lab.textContent = (r.created_at || "").slice(5, 10);
      svg.appendChild(lab);
    });
    host.appendChild(svg);
  }

  /* ==================================================== patients */
  function viewPatients() {
    content.innerHTML = "";
    var form = card("anim"); form.style.setProperty("--i", ".05s");
    form.appendChild(cardHead("Register a New Patient", "Auto-generated MRN on save"));
    var f = document.createElement("div");
    f.className = "form-grid";
    f.appendChild(field("Name *", input("name", "text", "Full name")));
    f.appendChild(field("Gender", select("gender", [["", "—"], ["Male", "Male"], ["Female", "Female"], ["Other", "Other"]])));
    f.appendChild(field("Date of Birth", input("dob", "date")));
    f.appendChild(field("Phone", input("phone", "tel", "03XX XXXXXXX")));
    f.appendChild(field("Address", input("address", "text", "Street, city")));
    f.appendChild(h("div", "form-actions"));
    form.appendChild(f);
    content.appendChild(form);

    var listCard = card("anim"); listCard.style.setProperty("--i", ".15s");
    listCard.appendChild(cardHead("Patient Records", "Search by name, MRN or phone"));
    listCard.appendChild(h("div", "table-wrap", ""));
    content.appendChild(listCard);
    var tbody = document.createElement("tbody");
    listCard.querySelector(".table-wrap").appendChild(makeTable(["MRN", "Name", "Gender", "Phone", "Registered"], tbody));
    renderPatientList(tbody, "");

    var actions = f.querySelector(".form-actions");
    actions.appendChild(btn("Save Patient", "btn-primary", function () {
      var name = f.querySelector("[name=name]").value.trim();
      if (!name) { toast("Name is required", "err"); return; }
      postJSON("/api/patients", {
        name: name,
        gender: f.querySelector("[name=gender]").value,
        dob: f.querySelector("[name=dob]").value,
        phone: f.querySelector("[name=phone]").value,
        address: f.querySelector("[name=address]").value
      }).then(function (r) {
        if (r.ok) { toast("Patient registered — " + r.data.mrn); renderPatientList(tbody, ""); }
        else toast(r.data.error || "Failed", "err");
      });
    }));
  }

  function renderPatientList(tbody, q) {
    getJSON("/api/patients?q=" + encodeURIComponent(q)).then(function (rows) {
      tbody.innerHTML = "";
      if (!rows.length) {
        var tr = h("tr"); tr.appendChild(h("td", "empty-row", "No patients found. Register one above.")); tbody.appendChild(tr);
        return;
      }
      rows.forEach(function (p, i) {
        var tr = h("tr", "anim"); tr.style.setProperty("--i", (i * 0.04) + "s");
        tr.appendChild(h("td", "mrn", p.mrn));
        tr.appendChild(h("td", "patient-cell", p.name));
        tr.appendChild(h("td", "muted-cell", p.gender || "—"));
        tr.appendChild(h("td", "muted-cell", p.phone || "—"));
        tr.appendChild(h("td", "muted-cell", p.created_at ? p.created_at.slice(0, 10) : "—"));
        tr.style.cursor = "pointer";
        tr.addEventListener("click", function () { openPatient(p.id); });
        tbody.appendChild(tr);
      });
    });
  }

  function openPatient(pid) {
    getJSON("/api/patients/" + pid).then(function (data) {
      var p = data.patient;
      var modal = h("div", "modal-backdrop");
      var box = h("div", "modal");
      box.appendChild(h("h3", null, p.name + " — " + p.mrn));
      var dl = h("div", "detail-list");
      [["Gender", p.gender], ["DOB", p.dob], ["Phone", p.phone], ["Address", p.address]].forEach(function (kv) {
        if (kv[1]) { var r = h("div", "detail-row"); r.appendChild(h("span", "muted", kv[0])); r.appendChild(h("span", null, kv[1])); dl.appendChild(r); }
      });
      box.appendChild(dl);
      box.appendChild(h("h4", null, "Visit history"));
      var vt = h("div", "table-wrap");
      var tb = document.createElement("tbody");
      vt.appendChild(makeTable(["Date", "Type", "Doctor", "Status", "Diagnosis"], tb));
      if (!data.visits.length) vt.appendChild(h("p", "muted", "No visits yet."));
      else data.visits.forEach(function (v) {
        var tr = h("tr");
        tr.appendChild(h("td", "muted-cell", (v.created_at || "").slice(0, 10)));
        tr.appendChild(h("td", v.visit_type));
        tr.appendChild(h("td", "muted-cell", v.doctor || "—"));
        tr.appendChild(h("td", "muted-cell", v.status));
        tr.appendChild(h("td", "muted-cell", v.diagnosis || "—"));
        tb.appendChild(tr);
      });
      box.appendChild(vt);
      var close = btn("Close", "btn-secondary", function () { document.body.removeChild(modal); });
      box.appendChild(h("div", "form-actions")).appendChild(close);
      modal.appendChild(box);
      modal.addEventListener("click", function (e) { if (e.target === modal) document.body.removeChild(modal); });
      document.body.appendChild(modal);
    });
  }

  /* ==================================================== OPD */
  function viewOPD() {
    content.innerHTML = "";
    var form = card("anim"); form.style.setProperty("--i", ".05s");
    form.appendChild(cardHead("Open OPD Visit", "Select a patient and record the encounter"));
    var f = document.createElement("div"); f.className = "form-grid";
    f.appendChild(field("Patient *", select("patient", [["", "— select —"]])));
    f.appendChild(field("Department", select("department", [["", "—"], ["General", "General"], ["Cardiology", "Cardiology"], ["Orthopaedics", "Orthopaedics"], ["Pediatrics", "Pediatrics"]] )));
    f.appendChild(field("Doctor", input("doctor", "text", "Dr. name")));
    f.appendChild(field("Diagnosis", input("diagnosis", "text", "Primary diagnosis")));
    f.appendChild(field("Notes", input("notes", "text", "Optional notes")));
    var act = h("div", "form-actions"); f.appendChild(act);
    form.appendChild(f);
    content.appendChild(form);

    fillPatientSelect(f.querySelector("[name=patient]"), function () {
      act.innerHTML = "";
      act.appendChild(btn("Start OPD Visit", "btn-primary", function () {
        var pid = parseInt(f.querySelector("[name=patient]").value, 10);
        if (!pid) { toast("Select a patient", "err"); return; }
        postJSON("/api/visits", {
          patient_id: pid, visit_type: "OPD",
          doctor: f.querySelector("[name=doctor]").value,
          department: f.querySelector("[name=department]").value,
          diagnosis: f.querySelector("[name=diagnosis]").value,
          notes: f.querySelector("[name=notes]").value
        }).then(function (r) {
          if (r.ok) { toast("OPD visit started"); startOrders(r.data.id, r.data); }
          else toast(r.data.error || "Failed", "err");
        });
      }));
    });

    var recent = card("anim"); recent.style.setProperty("--i", ".15s");
    recent.appendChild(cardHead("Recent OPD Visits", "Latest encounters"));
    recent.appendChild(h("div", "table-wrap", ""));
    content.appendChild(recent);
    var tb2 = document.createElement("tbody");
    recent.querySelector(".table-wrap").appendChild(makeTable(["Date", "Patient", "Doctor", "Diagnosis", "Status"], tb2));
    getJSON("/api/registers/opd").then(function (rows) {
      rows.slice(0, 20).forEach(function (r) {
        var tr = h("tr");
        tr.appendChild(h("td", "muted-cell", (r.created_at || "").slice(0, 10)));
        tr.appendChild(h("td", "patient-cell", r.name));
        tr.appendChild(h("td", "muted-cell", r.doctor || "—"));
        tr.appendChild(h("td", "muted-cell", r.diagnosis || "—"));
        tr.appendChild(h("td", "muted-cell", r.status));
        tb2.appendChild(tr);
      });
    });
  }

  function startOrders(vid, visit) {
    var modal = h("div", "modal-backdrop");
    var box = h("div", "modal");
    box.appendChild(h("h3", null, "Orders — Visit #" + vid));
    var f = document.createElement("div"); f.className = "form-grid";
    f.appendChild(field("Item type", select("item_type", [["medicine", "Medicine"], ["lab", "Lab"], ["radiology", "Radiology"]] )));
    f.appendChild(field("Item name", input("item_name", "text", "e.g. Amoxicillin 500mg")));
    f.appendChild(field("Dosage", input("dosage", "text", "e.g. 1 tablet twice daily")));
    f.appendChild(h("div", "form-actions"));
    box.appendChild(f);
    var owrap = h("div", "table-wrap");
    var otb = document.createElement("tbody");
    owrap.appendChild(makeTable(["Item", "Type", "Dosage"], otb));
    box.appendChild(h("h4", null, "Orders added"));
    box.appendChild(owrap);
    var close = btn("Finish Visit", "btn-primary", function () {
      postJSON("/api/bills", {
        visit_id: vid, patient_id: visit.patient_id,
        total: 0, paid: 0, status: "unpaid",
        items: [{ description: "OPD consultation", amount: 0 }]
      }).then(function () { document.body.removeChild(modal); toast("Visit completed — bill created"); });
    });
    f.querySelector(".form-actions").appendChild(btn("Add Order", "btn-secondary", function () {
      var name = f.querySelector("[name=item_name]").value.trim();
      if (!name) { toast("Item name required", "err"); return; }
      postJSON("/api/visits/" + vid + "/orders", {
        item_type: f.querySelector("[name=item_type]").value,
        item_name: name, dosage: f.querySelector("[name=dosage]").value
      }).then(function (r) {
        if (r.ok) {
          toast("Order added");
          var tr = h("tr");
          tr.appendChild(h("td", "patient-cell", r.data.item_name));
          tr.appendChild(h("td", "muted-cell", r.data.item_type));
          tr.appendChild(h("td", "muted-cell", r.data.dosage || "—"));
          otb.appendChild(tr);
        }
      });
    }));
    box.appendChild(h("div", "form-actions")).appendChild(close);
    modal.appendChild(box);
    modal.addEventListener("click", function (e) { if (e.target === modal) document.body.removeChild(modal); });
    document.body.appendChild(modal);
  }

  /* ==================================================== pharmacy */
  function viewPharmacy() {
    content.innerHTML = "";
    var form = card("anim"); form.style.setProperty("--i", ".05s");
    form.appendChild(cardHead("Add Stock Item", "Medicine inventory with batch and expiry"));
    var f = document.createElement("div"); f.className = "form-grid";
    f.appendChild(field("Name *", input("name", "text", "e.g. Amoxicillin 500mg")));
    f.appendChild(field("Batch", input("batch", "text", "Batch no.")));
    f.appendChild(field("Expiry", input("expiry", "date")));
    f.appendChild(field("Stock Qty", input("stock_qty", "number", "0")));
    f.appendChild(field("Unit Price", input("unit_price", "number", "0")));
    var act = h("div", "form-actions"); f.appendChild(act);
    form.appendChild(f);
    content.appendChild(form);

    var listCard = card("anim"); listCard.style.setProperty("--i", ".15s");
    listCard.appendChild(cardHead("Pharmacy Stock", "Current inventory"));
    listCard.appendChild(h("div", "table-wrap", ""));
    content.appendChild(listCard);
    var tbody = document.createElement("tbody");
    listCard.querySelector(".table-wrap").appendChild(makeTable(["Name", "Batch", "Expiry", "Stock", "Price"], tbody));
    renderPharmacy(tbody);

    act.appendChild(btn("Add Stock", "btn-primary", function () {
      var name = f.querySelector("[name=name]").value.trim();
      if (!name) { toast("Name required", "err"); return; }
      postJSON("/api/pharmacy/items", {
        name: name, batch: f.querySelector("[name=batch]").value,
        expiry: f.querySelector("[name=expiry]").value,
        stock_qty: f.querySelector("[name=stock_qty]").value,
        unit_price: f.querySelector("[name=unit_price]").value
      }).then(function (r) {
        if (r.ok) { toast("Stock item added"); renderPharmacy(tbody); }
        else toast(r.data.error || "Failed", "err");
      });
    }));
  }

  function renderPharmacy(tbody) {
    getJSON("/api/pharmacy/items").then(function (rows) {
      tbody.innerHTML = "";
      if (!rows.length) { tbody.appendChild(h("tr")).appendChild(h("td", "empty-row", "No stock. Add items above.")); return; }
      rows.forEach(function (it, i) {
        var tr = h("tr", "anim"); tr.style.setProperty("--i", (i * 0.04) + "s");
        tr.appendChild(h("td", "patient-cell", it.name));
        tr.appendChild(h("td", "muted-cell", it.batch || "—"));
        tr.appendChild(h("td", "muted-cell", it.expiry || "—"));
        var stockTd = h("td", "muted-cell", String(it.stock_qty));
        if (it.stock_qty <= 5) stockTd.className = "muted-cell low-stock";
        tr.appendChild(stockTd);
        tr.appendChild(h("td", "muted-cell", money(it.unit_price)));
        tbody.appendChild(tr);
      });
    });
  }

  /* ==================================================== billing */
  function viewBilling() {
    content.innerHTML = "";
    var card1 = card("anim"); card1.style.setProperty("--i", ".05s");
    card1.appendChild(cardHead("Create Bill", "Bill a patient for a visit"));
    var f = document.createElement("div"); f.className = "form-grid";
    f.appendChild(field("Patient *", select("patient", [["", "— select —"]])));
    f.appendChild(field("Visit ID", input("visit_id", "number", "Visit id")));
    f.appendChild(field("Total Amount", input("total", "number", "0")));
    f.appendChild(field("Amount Paid", input("paid", "number", "0")));
    f.appendChild(field("Status", select("status", [["unpaid", "Unpaid"], ["partial", "Partial"], ["paid", "Paid"]])));
    var act = h("div", "form-actions"); f.appendChild(act);
    card1.appendChild(f);
    content.appendChild(card1);

    var listCard = card("anim"); listCard.style.setProperty("--i", ".15s");
    listCard.appendChild(cardHead("Bills", "Recent invoices"));
    listCard.appendChild(h("div", "table-wrap", ""));
    content.appendChild(listCard);
    var tbody = document.createElement("tbody");
    listCard.querySelector(".table-wrap").appendChild(makeTable(["Date", "Patient", "Visit", "Total", "Paid", "Status"], tbody));
    renderBills(tbody);

    fillPatientSelect(f.querySelector("[name=patient]"), function () {
      act.innerHTML = "";
      act.appendChild(btn("Create Bill", "btn-primary", function () {
        var pid = parseInt(f.querySelector("[name=patient]").value, 10);
        var vid = parseInt(f.querySelector("[name=visit_id]").value, 10);
        if (!pid || !vid) { toast("Patient and Visit ID required", "err"); return; }
        postJSON("/api/bills", {
          visit_id: vid, patient_id: pid,
          total: f.querySelector("[name=total]").value,
          paid: f.querySelector("[name=paid]").value,
          status: f.querySelector("[name=status]").value,
          items: [{ description: "Consultation", amount: f.querySelector("[name=total]").value }]
        }).then(function (r) {
          if (r.ok) { toast("Bill created"); renderBills(tbody); }
          else toast(r.data.error || "Failed", "err");
        });
      }));
    });
  }

  function renderBills(tbody) {
    getJSON("/api/bills").then(function (rows) {
      tbody.innerHTML = "";
      if (!rows.length) { tbody.appendChild(h("tr")).appendChild(h("td", "empty-row", "No bills yet.")); return; }
      rows.forEach(function (b, i) {
        var tr = h("tr", "anim"); tr.style.setProperty("--i", (i * 0.04) + "s");
        tr.appendChild(h("td", "muted-cell", (b.created_at || "").slice(0, 10)));
        tr.appendChild(h("td", "patient-cell", b.patient_name));
        tr.appendChild(h("td", "muted-cell", b.visit_id));
        tr.appendChild(h("td", "muted-cell", money(b.total)));
        tr.appendChild(h("td", "muted-cell", money(b.paid)));
        var st = h("td"); st.appendChild(h("span", "tag " + b.status, b.status));
        tr.appendChild(st);
        tbody.appendChild(tr);
      });
    });
  }

  /* ==================================================== admissions / discharge */
  function viewAdmissions() {
    content.innerHTML = "";
    var form = card("anim"); form.style.setProperty("--i", ".05s");
    form.appendChild(cardHead("Admit Patient (IPD)", "Convert an OPD visit into an inpatient admission"));
    var f = document.createElement("div"); f.className = "form-grid";
    f.appendChild(field("Patient *", select("patient", [["", "— select —"]])));
    f.appendChild(field("Visit ID *", input("visit_id", "number", "OPD visit id")));
    f.appendChild(field("Ward", select("ward", [["", "—"], ["ICU", "ICU"], ["General", "General"], ["Maternity", "Maternity"], ["Private", "Private"]] )));
    f.appendChild(field("Bed", input("bed", "text", "e.g. Bed 4")));
    var act = h("div", "form-actions"); f.appendChild(act);
    form.appendChild(f);
    content.appendChild(form);

    var listCard = card("anim"); listCard.style.setProperty("--i", ".15s");
    listCard.appendChild(cardHead("Current Admissions", "Click Discharge to finalize with summary"));
    listCard.appendChild(h("div", "table-wrap", ""));
    content.appendChild(listCard);
    var tbody = document.createElement("tbody");
    listCard.querySelector(".table-wrap").appendChild(makeTable(["Patient", "MRN", "Ward", "Bed", "Status", "Action"], tbody));
    renderAdmissions(tbody);

    fillPatientSelect(f.querySelector("[name=patient]"), function () {
      act.innerHTML = "";
      act.appendChild(btn("Admit", "btn-primary", function () {
        var pid = parseInt(f.querySelector("[name=patient]").value, 10);
        var vid = parseInt(f.querySelector("[name=visit_id]").value, 10);
        if (!pid || !vid) { toast("Patient and Visit ID required", "err"); return; }
        postJSON("/api/admissions", {
          visit_id: vid, ward: f.querySelector("[name=ward]").value,
          bed: f.querySelector("[name=bed]").value
        }).then(function (r) {
          if (r.ok) { toast("Patient admitted"); renderAdmissions(tbody); }
          else toast(r.data.error || "Failed", "err");
        });
      }));
    });
  }

  function renderAdmissions(tbody) {
    getJSON("/api/admissions").then(function (rows) {
      tbody.innerHTML = "";
      if (!rows.length) { tbody.appendChild(h("tr")).appendChild(h("td", "empty-row", "No admissions.")); return; }
      rows.forEach(function (a, i) {
        var tr = h("tr", "anim"); tr.style.setProperty("--i", (i * 0.04) + "s");
        tr.appendChild(h("td", "patient-cell", a.patient_name));
        tr.appendChild(h("td", "mrn", a.mrn));
        tr.appendChild(h("td", "muted-cell", a.ward || "—"));
        tr.appendChild(h("td", "muted-cell", a.bed || "—"));
        var st = h("td"); st.appendChild(h("span", "tag " + (a.status === "admitted" ? "admitted" : "discharged"), a.status));
        tr.appendChild(st);
        var ad = h("td");
        if (a.status === "admitted") {
          ad.appendChild(btn("Discharge", "btn-sm", function () { dischargeDialog(a, tbody); }));
        } else { ad.appendChild(h("span", "muted", "—")); }
        tr.appendChild(ad);
        tbody.appendChild(tr);
      });
    });
  }

  function dischargeDialog(a, tbody) {
    var modal = h("div", "modal-backdrop");
    var box = h("div", "modal");
    box.appendChild(h("h3", null, "Discharge — " + a.patient_name));
    box.appendChild(h("p", "muted", "Finalize the admission with a discharge summary. This marks the visit discharged and generates the IPD record."));
    var sum = document.createElement("textarea");
    sum.placeholder = "Discharge summary: condition on discharge, follow-up, medications...";
    sum.className = "textarea";
    box.appendChild(sum);
    var act = h("div", "form-actions");
    act.appendChild(btn("Confirm Discharge", "btn-primary", function () {
      postJSON("/api/admissions/" + a.id + "/discharge", { summary: sum.value }).then(function (r) {
        if (r.ok) { document.body.removeChild(modal); toast("Patient discharged — summary saved"); renderAdmissions(tbody); }
        else toast(r.data.error || "Failed", "err");
      });
    }));
    act.appendChild(btn("Cancel", "btn-secondary", function () { document.body.removeChild(modal); }));
    box.appendChild(act);
    modal.appendChild(box);
    modal.addEventListener("click", function (e) { if (e.target === modal) document.body.removeChild(modal); });
    document.body.appendChild(modal);
  }

  /* ==================================================== registers */
  function viewRegisters() {
    content.innerHTML = "";
    var row = h("section", "grid-row row-charts");

    var opd = card("anim"); opd.style.setProperty("--i", ".05s");
    opd.appendChild(cardHead("OPD Register", "Auto-generated from OPD visits"));
    opd.appendChild(h("div", "table-wrap", ""));
    var otb = document.createElement("tbody");
    opd.querySelector(".table-wrap").appendChild(makeTable(["Date", "MRN", "Patient", "Doctor", "Dept", "Diagnosis"], otb));
    row.appendChild(opd);

    var ipd = card("anim"); ipd.style.setProperty("--i", ".15s");
    ipd.appendChild(cardHead("IPD Register", "Auto-generated from admissions"));
    ipd.appendChild(h("div", "table-wrap", ""));
    var itb = document.createElement("tbody");
    ipd.querySelector(".table-wrap").appendChild(makeTable(["Admitted", "MRN", "Patient", "Ward", "Bed", "Status"], itb));
    row.appendChild(ipd);
    content.appendChild(row);

    getJSON("/api/registers/opd").then(function (rows) {
      rows.forEach(function (r) {
        var tr = h("tr");
        tr.appendChild(h("td", "muted-cell", (r.created_at || "").slice(0, 16)));
        tr.appendChild(h("td", "mrn", r.mrn));
        tr.appendChild(h("td", "patient-cell", r.name));
        tr.appendChild(h("td", "muted-cell", r.doctor || "—"));
        tr.appendChild(h("td", "muted-cell", r.department || "—"));
        tr.appendChild(h("td", "muted-cell", r.diagnosis || "—"));
        otb.appendChild(tr);
      });
    });
    getJSON("/api/registers/ipd").then(function (rows) {
      rows.forEach(function (r) {
        var tr = h("tr");
        tr.appendChild(h("td", "muted-cell", (r.admitted_at || "").slice(0, 16)));
        tr.appendChild(h("td", "mrn", r.mrn));
        tr.appendChild(h("td", "patient-cell", r.name));
        tr.appendChild(h("td", "muted-cell", r.ward || "—"));
        tr.appendChild(h("td", "muted-cell", r.bed || "—"));
        var st = h("td"); st.appendChild(h("span", "tag " + (r.status === "admitted" ? "admitted" : "discharged"), r.status));
        tr.appendChild(st);
        itb.appendChild(tr);
      });
    });
  }

  /* ==================================================== Encounter (master-detail workspace) */
  function viewEncounter() {
    content.innerHTML = "";
    var state = {
      patients: [], selPatient: null, selVisitId: null,
      orders: [], consultationFee: 0, pharmacyStock: []
    };

    var layout = h("div", "encounter-layout anim");
    layout.style.setProperty("--i", ".05s");

    /* ============ LEFT: patient list ============ */
    var left = h("div", "panel panel-left");
    var lhead = h("div", "panel-head");
    lhead.appendChild(h("h3", null, "Patients"));
    var lsearch = input("psearch", "text", "Search name / MRN / phone");
    lsearch.className = "panel-search";
    lhead.appendChild(lsearch);
    left.appendChild(lhead);

    var newp = h("div", "new-patient");
    newp.appendChild(h("span", "muted", "+ New patient: "));
    var npInput = input("npname", "text", "Enter name and press Enter");
    npInput.className = "np-input";
    newp.appendChild(npInput);
    left.appendChild(newp);

    var plist = h("div", "patient-list");
    left.appendChild(plist);
    layout.appendChild(left);

    /* ============ RIGHT: encounter workspace ============ */
    var right = h("div", "panel panel-right");
    var rhead = h("div", "panel-head panel-head-right");
    rhead.appendChild(h("h3", null, "Encounter Workspace"));
    rhead.appendChild(h("span", "panel-hint", "Select a patient · allocate services · generate invoice"));
    right.appendChild(rhead);

    var workspace = h("div", "workspace");
    right.appendChild(workspace);
    layout.appendChild(right);

    content.appendChild(layout);

    /* ---- workspace content ---- */
    function renderWorkspace() {
      workspace.innerHTML = "";
      if (!state.selPatient) {
        var empty = h("div", "workspace-empty");
        empty.appendChild(h("div", "empty-icon", "+"));
        empty.appendChild(h("p", "empty-title", "Select a patient to start"));
        empty.appendChild(h("p", "muted", "Pick a patient from the left, or add a new one. Then allocate any service and generate the invoice — all from here."));
        workspace.appendChild(empty);
        return;
      }

      var p = state.selPatient;

      var header = h("div", "patient-header");
      header.appendChild(h("div", "ph-name", p.name));
      var phmeta = h("div", "ph-meta");
      phmeta.appendChild(h("span", "ph-mrn", p.mrn));
      if (p.phone) phmeta.appendChild(h("span", "muted", p.phone));
      if (p.gender) phmeta.appendChild(h("span", "muted", p.gender));
      header.appendChild(phmeta);
      workspace.appendChild(header);

      var details = h("div", "details-row");
      var df = document.createElement("div"); df.className = "form-grid";
      df.appendChild(field("Department", select("d_dept", [["", "-"], ["General", "General"], ["Cardiology", "Cardiology"], ["Orthopaedics", "Orthopaedics"], ["Pediatrics", "Pediatrics"]] )));
      df.appendChild(field("Doctor", input("d_doctor", "text", "Dr. name")));
      df.appendChild(field("Diagnosis", input("d_diag", "text", "Primary diagnosis")));
      df.appendChild(field("Consultation fee", input("d_fee", "number", "0")));
      details.appendChild(df);
      workspace.appendChild(details);

      var palCard = card("section-card");
      palCard.appendChild(cardHead("Available Services", "Click any service to allocate it to this patient"));
      var palGrid = h("div", "palette-grid");
      palGrid.appendChild(serviceTile("consultation", "Consultation", "0", "Add consultation fee"));
      if (state.pharmacyStock.length) {
        state.pharmacyStock.forEach(function (it) {
          palGrid.appendChild(serviceTile("medicine:" + it.id, it.name, money(it.unit_price), "Stock: " + it.stock_qty, it.stock_qty <= 5));
        });
      } else {
        palGrid.appendChild(serviceTile("medicine:__none", "No medicines in stock", "-", "Add stock in Pharmacy"));
      }
      palGrid.appendChild(serviceTile("lab", "Lab Test", "-", "Enter charge on allocate"));
      palGrid.appendChild(serviceTile("radiology", "Radiology", "-", "Enter charge on allocate"));
      palCard.appendChild(palGrid);
      workspace.appendChild(palCard);

      var allocCard = card("section-card");
      allocCard.appendChild(cardHead("Allocated to " + p.name, "Services assigned to this patient"));
      var awrap = h("div", "table-wrap");
      var atb = document.createElement("tbody");
      awrap.appendChild(makeTable(["Service", "Type", "Qty", "Price", "Status", "Remove"], atb));
      allocCard.appendChild(awrap);
      workspace.appendChild(allocCard);

      var invCard = card("section-card invoice-card");
      invCard.appendChild(cardHead("Invoice", "Live total - generate the final bill"));
      var iwrap = h("div", "table-wrap");
      var itb = document.createElement("tbody");
      iwrap.appendChild(makeTable(["Description", "Amount"], itb));
      invCard.appendChild(iwrap);
      var totalRow = h("div", "total-row");
      totalRow.appendChild(h("span", "muted", "Total payable"));
      totalRow.appendChild(h("span", "total-amount", "PKR 0"));
      invCard.appendChild(totalRow);
      var ia = h("div", "form-actions");
      ia.appendChild(btn("Generate Invoice", "btn-primary", function () { finishEncounter(); }));
      invCard.appendChild(ia);
      workspace.appendChild(invCard);

      palGrid.querySelectorAll(".tile").forEach(function (tile) {
        tile.addEventListener("click", function () {
          allocateService(tile.dataset.key, atb, itb, totalRow, df);
        });
      });
      df.querySelector("[name=d_fee]").addEventListener("input", function (e) {
        state.consultationFee = parseFloat(e.target.value) || 0;
        updateInvoice(itb, totalRow);
      });
      renderAllocated(atb, itb, totalRow);
    }

    function ensureVisit(df) {
      if (!state.selPatient) return false;
      if (!state.selVisitId) {
        state.consultationFee = parseFloat(df.querySelector("[name=d_fee]").value) || 0;
        postJSON("/api/visits", {
          patient_id: state.selPatient.id, visit_type: "OPD",
          doctor: df.querySelector("[name=d_doctor]").value,
          department: df.querySelector("[name=d_dept]").value,
          diagnosis: df.querySelector("[name=d_diag]").value
        }).then(function (r) {
          if (r.ok) { state.selVisitId = r.data.id; toast("Encounter opened for " + state.selPatient.name); }
          else toast(r.data.error || "Failed", "err");
        });
      }
      return true;
    }

    function allocateService(key, atb, itb, totalRow, df) {
      if (!ensureVisit(df)) return;
      var type, name, price = 0, itemId = null, qty = 1;
      if (key === "consultation") {
        type = "consultation"; name = "Consultation fee"; price = state.consultationFee;
      } else if (key.indexOf("medicine:") === 0 && key !== "medicine:__none") {
        var id = parseInt(key.split(":")[1], 10);
        var it = null;
        state.pharmacyStock.forEach(function (x) { if (x.id === id) it = x; });
        if (!it) { toast("Item not found", "err"); return; }
        if (it.stock_qty < qty) { toast("Insufficient stock", "err"); return; }
        type = "medicine"; name = it.name; price = it.unit_price * qty; itemId = it.id;
      } else if (key === "lab") {
        type = "lab"; name = prompt("Enter lab test name:", "Blood Test");
        if (!name) return;
        price = parseFloat(prompt("Enter charge:", "0")) || 0;
      } else if (key === "radiology") {
        type = "radiology"; name = prompt("Enter radiology test:", "X-Ray");
        if (!name) return;
        price = parseFloat(prompt("Enter charge:", "0")) || 0;
      }

      if (type === "consultation") {
        state.orders.push({ type: type, name: name, qty: 1, price: price, dispensed: true, order: null });
        toast("Consultation added");
      } else {
        postJSON("/api/visits/" + state.selVisitId + "/orders", {
          item_type: type, item_name: name, dosage: ""
        }).then(function (ord) {
          if (!ord.ok) { toast(ord.data.error || "Failed", "err"); return; }
          if (type === "medicine") {
            postJSON("/api/pharmacy/dispense", { order_id: ord.data.id, item_id: itemId, qty: qty }).then(function (d) {
              if (d.ok) {
                state.orders.push({ type: type, name: name, qty: qty, price: price, dispensed: true, order: ord.data });
                toast("Allocated & dispensed - " + name);
              } else toast(d.data.error || "Dispense failed", "err");
            });
          } else {
            state.orders.push({ type: type, name: name, qty: qty, price: price, dispensed: false, order: ord.data });
            toast("Allocated - " + name);
          }
          renderAllocated(atb, itb, totalRow);
        });
      }
      renderAllocated(atb, itb, totalRow);
    }

    function renderAllocated(atb, itb, totalRow) {
      atb.innerHTML = "";
      state.orders.forEach(function (o, i) {
        var tr = h("tr", "anim");
        tr.style.setProperty("--i", (i * 0.04) + "s");
        tr.appendChild(h("td", "patient-cell", o.name));
        tr.appendChild(h("td", "muted-cell", o.type));
        tr.appendChild(h("td", "muted-cell", String(o.qty)));
        tr.appendChild(h("td", "muted-cell", o.price > 0 ? money(o.price) : "-"));
        var st = h("td");
        if (o.type === "medicine" && o.dispensed) st.appendChild(h("span", "tag in-opd", "Dispensed"));
        else if (o.type === "consultation") st.appendChild(h("span", "tag in-opd", "Fee"));
        else st.appendChild(h("span", "tag pending", "Added"));
        tr.appendChild(st);
        var rt = h("td");
        rt.appendChild(btn("x", "btn-sm danger", function () {
          state.orders.splice(i, 1);
          renderAllocated(atb, itb, totalRow);
        }));
        tr.appendChild(rt);
        atb.appendChild(tr);
      });
      if (!state.orders.length) {
        atb.appendChild(h("tr")).appendChild(h("td", "empty-row", "No services allocated yet - click a service above."));
      }
      updateInvoice(itb, totalRow);
    }

    function updateInvoice(itb, totalRow) {
      itb.innerHTML = "";
      state.orders.forEach(function (o) {
        var tr = h("tr");
        tr.appendChild(h("td", "muted-cell", o.name));
        tr.appendChild(h("td", "muted-cell", o.price > 0 ? money(o.price) : "-"));
        itb.appendChild(tr);
      });
      if (!state.orders.length) itb.appendChild(h("tr")).appendChild(h("td", "empty-row", "Nothing yet."));
      var total = state.orders.reduce(function (s, o) { return s + (o.price || 0); }, 0);
      totalRow.querySelector(".total-amount").textContent = money(total);
    }

    function finishEncounter() {
      if (!state.selPatient) { toast("Select a patient first", "err"); return; }
      if (!state.selVisitId) { toast("Allocate a service first", "err"); return; }
      var total = state.orders.reduce(function (s, o) { return s + (o.price || 0); }, 0);
      var items = state.orders.filter(function (o) { return o.price > 0; }).map(function (o) {
        return { description: o.name, amount: o.price };
      });
      postJSON("/api/bills", {
        visit_id: state.selVisitId, patient_id: state.selPatient.id,
        total: total, paid: 0, status: "unpaid", items: items
      }).then(function (r) {
        if (r.ok) {
          toast("Invoice generated - bill #" + r.data.id + ", " + money(total));
          state.orders = []; state.selVisitId = null;
          renderWorkspace();
          renderPatientList();
        } else toast(r.data.error || "Failed", "err");
      });
    }

    function renderPatientList() {
      plist.innerHTML = "";
      if (!state.patients.length) {
        plist.appendChild(h("p", "muted list-empty", "No patients yet. Add one above."));
        return;
      }
      state.patients.forEach(function (p) {
        var item = h("div", "patient-item" + (state.selPatient && state.selPatient.id === p.id ? " active" : ""));
        var top = h("div", "pi-top");
        top.appendChild(h("span", "pi-name", p.name));
        top.appendChild(h("span", "pi-mrn", p.mrn));
        var meta = h("div", "pi-meta");
        var bits = [];
        if (p.phone) bits.push(p.phone);
        if (p.gender) bits.push(p.gender);
        meta.appendChild(h("span", "muted", bits.join(" - ") || "-"));
        item.appendChild(top);
        item.appendChild(meta);
        item.addEventListener("click", function () { selectPatient(p); });
        plist.appendChild(item);
      });
    }

    function selectPatient(p) {
      state.selPatient = p;
      state.orders = []; state.selVisitId = null; state.consultationFee = 0;
      renderPatientList();
      renderWorkspace();
    }

    function loadPatients(q) {
      getJSON("/api/patients?q=" + encodeURIComponent(q || "")).then(function (rows) {
        state.patients = rows;
        renderPatientList();
      });
    }

    lsearch.addEventListener("input", function (e) { loadPatients(e.target.value.trim()); });

    npInput.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        var name = npInput.value.trim();
        if (!name) return;
        postJSON("/api/patients", { name: name }).then(function (r) {
          if (r.ok) {
            npInput.value = "";
            loadPatients(lsearch.value.trim());
            selectPatient(r.data);
            toast("Patient added - " + r.data.mrn);
          } else toast(r.data.error || "Failed", "err");
        });
      }
    });

    getJSON("/api/pharmacy/items").then(function (items) { state.pharmacyStock = items; });
    loadPatients("");
    renderWorkspace();
  }

  function serviceTile(key, name, price, sub, lowStock) {
    var tile = h("button", "tile" + (lowStock ? " tile-low" : ""));
    tile.type = "button";
    tile.dataset.key = key;
    tile.appendChild(h("span", "tile-name", name));
    tile.appendChild(h("span", "tile-price", price));
    if (sub) tile.appendChild(h("span", "tile-sub muted", sub));
    return tile;
  }

  /* ---------- shared builders ---------- */
  function cardHead(title, sub) {
    var head = h("div", "card-head");
    var left = h("div");
    left.appendChild(h("h3", null, title));
    if (sub) left.appendChild(h("p", "card-sub", sub));
    head.appendChild(left);
    return head;
  }
  function makeTable(headers, tbody) {
    var table = h("table", "table");
    var thead = h("thead");
    var tr = h("tr");
    headers.forEach(function (hd) { tr.appendChild(h("th", null, hd)); });
    thead.appendChild(tr);
    table.appendChild(thead);
    table.appendChild(tbody);
    return table;
  }
  function fillPatientSelect(sel, cb) {
    getJSON("/api/patients").then(function (rows) {
      sel.innerHTML = "";
      var op0 = h("option", null, "— select —"); op0.value = ""; sel.appendChild(op0);
      rows.forEach(function (p) {
        var op = h("option", null, p.name + " (" + p.mrn + ")");
        op.value = p.id; sel.appendChild(op);
      });
      if (cb) cb();
    });
  }

  /* ---------- router ---------- */
  var VIEWS = {
    encounter: viewEncounter,
    dashboard: viewDashboard,
    patients: viewPatients,
    opd: viewOPD,
    pharmacy: viewPharmacy,
    billing: viewBilling,
    admissions: viewAdmissions,
    registers: viewRegisters
  };

  function route() {
    var id = (location.hash || "#encounter").slice(1);
    if (!VIEWS[id]) id = "encounter";
    renderNav(id);
    pageTitle.textContent = (MODULES.filter(function (m) { return m.id === id; })[0] || {}).label || "Dashboard";
    content.innerHTML = "";
    VIEWS[id]();
  }

  /* ---------- search (patients quick) ---------- */
  document.getElementById("searchInput").addEventListener("input", function (e) {
    var q = e.target.value.trim();
    if (location.hash === "#patients" || location.hash === "") {
      var tb = content.querySelector("tbody");
      if (tb) renderPatientList(tb, q);
    }
  });

  /* ---------- date + boot ---------- */
  function renderDate() {
    var d = new Date();
    var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    document.getElementById("pageDate").textContent =
      days[d.getDay()] + ", " + d.getDate() + " " + months[d.getMonth()] + " " + d.getFullYear();
  }

  window.addEventListener("hashchange", route);
  renderDate();
  route();
})();
