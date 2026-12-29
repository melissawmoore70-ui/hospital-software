/* ============================================================
   MediCare HMS — Dashboard logic
   Framework-free. All data below is placeholder content that
   stands in for the production API of the hospital system.
   ============================================================ */
(function () {
  "use strict";

  /* ---------- Placeholder data (minimal) ---------- */
  var DATA = {
    days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    flow: {
      opd: [212, 228, 236, 251, 268],
      ipd: [24, 26, 25, 29, 32]
    },
    revenue: [
      { name: "OPD", value: 412 },
      { name: "Pharmacy", value: 296 },
      { name: "IPD", value: 358 }
    ],
    wards: [
      { name: "ICU", occupied: 16, total: 20 },
      { name: "General Ward", occupied: 71, total: 80 },
      { name: "Maternity", occupied: 24, total: 40 }
    ],
    kpis: [
      { label: "Patients Today", value: "1,247", icon: icUser, bar: "var(--accent)", soft: "var(--accent-soft)",
        delta: "+8.2%", dir: "up" },
      { label: "IPD Admissions", value: "35", icon: icBed, bar: "var(--accent-2)", soft: "var(--accent-soft)",
        delta: "+6", dir: "up" },
      { label: "Revenue", value: "PKR 1.24M", icon: icBill, bar: "var(--ok)", soft: "rgba(16,185,129,0.14)",
        delta: "+11.4%", dir: "up" },
      { label: "Bed Occupancy", value: "80%", icon: icChart, bar: "var(--warn)", soft: "rgba(245,158,11,0.14)",
        delta: "41 free", dir: "flat" }
    ],
    patients: [
      { mrn: "MRN-10431", name: "Ayesha Khan", dept: "OPD", doctor: "Dr. N. Zafar", status: "in-opd" },
      { mrn: "MRN-10430", name: "Umar Farooq", dept: "IPD · Ward 4", doctor: "Dr. S. Ahmed", status: "admitted" },
      { mrn: "MRN-10429", name: "Sana Malik", dept: "Laboratory", doctor: "Dr. R. Iqbal", status: "pending" }
    ],
    appts: [
      { time: "08:30", patient: "Sana Malik", doctor: "Dr. N. Zafar — Cardiology" },
      { time: "09:15", patient: "Bilal Ahmed", doctor: "Dr. K. Anwar — Orthopaedics" },
      { time: "10:00", patient: "Ayesha Khan", doctor: "Dr. R. Iqbal — General" }
    ]
  };

  /* ---------- Inline icon SVGs ---------- */
  function icUser() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.4"/><path d="M3 20c.8-3.2 3-5 6-5s5.2 1.8 6 5"/><path d="M16 4.7a3.4 3.4 0 0 1 0 6.7"/><path d="M18.2 15.5c1.9.8 3 2.3 3.5 4.5"/></svg>';
  }
  function icBed() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18V7"/><path d="M3 12h18v6"/><path d="M3 15.5h18"/><path d="M21 12V9.5A2.5 2.5 0 0 0 18.5 7H13v5"/></svg>';
  }
  function icBill() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3h14v18l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4-2 1.4L5 21z"/><path d="M9 8h6"/><path d="M9 12h6"/></svg>';
  }
  function icChart() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/></svg>';
  }

  var STATUS_LABEL = {
    "in-opd": "In OPD", admitted: "Admitted", pending: "Pending", discharged: "Discharged"
  };

  /* ---------- DOM helpers ---------- */
  function el(id) { return document.getElementById(id); }
  function h(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  /* ---------- KPI cards ---------- */
  function renderKpis() {
    var grid = el("kpiGrid");
    DATA.kpis.forEach(function (k) {
      var card = h("article", "kpi");
      card.style.setProperty("--bar", k.bar);
      card.style.setProperty("--icon-soft", k.soft);

      var top = h("div", "kpi-top");
      var icon = h("div", "kpi-icon");
      icon.innerHTML = k.icon();
      top.appendChild(h("span", "kpi-label", k.label));
      top.appendChild(icon);

      card.appendChild(top);
      card.appendChild(h("div", "kpi-value", k.value));

      var delta = h("div", "kpi-delta " + k.dir);
      delta.textContent = (k.dir === "up" ? "▲ " : k.dir === "down" ? "▼ " : "• ") + k.delta;
      card.appendChild(delta);
      card.classList.add("anim");
      card.style.setProperty("--i", (i * 0.06) + "s");
      grid.appendChild(card);
    });
  }

  /* ---------- Patient flow: grouped bars, pure SVG ---------- */
  function renderFlowChart() {
    var host = el("flowChart");
    var W = 720, H = 240, padL = 42, padB = 30, padT = 14, padR = 8;
    var innerW = W - padL - padR, innerH = H - padB - padT;
    var groups = DATA.days.length;
    var max = 300;
    var groupW = innerW / groups;
    var barW = Math.min(26, groupW / 3.4);

    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");

    // grid + Y labels
    for (var g = 0; g <= 4; g++) {
      var yVal = Math.round(max * (1 - g / 4));
      var y = padT + (innerH * g) / 4;
      var line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", padL); line.setAttribute("x2", W - padR);
      line.setAttribute("y1", y); line.setAttribute("y2", y);
      line.setAttribute("stroke", "rgba(100,116,139,0.16)");
      svg.appendChild(line);
      var lab = document.createElementNS("http://www.w3.org/2000/svg", "text");
      lab.setAttribute("x", padL - 8); lab.setAttribute("y", y + 4);
      lab.setAttribute("text-anchor", "end");
      lab.setAttribute("fill", "#94a3b8");
      lab.setAttribute("font-size", "10");
      lab.textContent = yVal;
      svg.appendChild(lab);
    }

    DATA.days.forEach(function (day, i) {
      var cx = padL + groupW * i + groupW / 2;
      var h1 = (DATA.flow.opd[i] / max) * innerH;
      var h2 = (DATA.flow.ipd[i] / max) * innerH;

      var bar1 = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      bar1.setAttribute("x", cx - barW - 4); bar1.setAttribute("y", padT + innerH - h1);
      bar1.setAttribute("width", barW); bar1.setAttribute("height", h1);
      bar1.setAttribute("rx", 4);
      bar1.setAttribute("fill", "#0ea5e9");
      bar1.classList.add("grow-bar");
      bar1.style.setProperty("--d", (i * 0.08 + 0.1) + "s");
      svg.appendChild(bar1);

      var bar2 = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      bar2.setAttribute("x", cx + 4); bar2.setAttribute("y", padT + innerH - h2);
      bar2.setAttribute("width", barW); bar2.setAttribute("height", h2);
      bar2.setAttribute("rx", 4);
      bar2.setAttribute("fill", "#7dd3fc");
      bar2.classList.add("grow-bar");
      bar2.style.setProperty("--d", (i * 0.08 + 0.15) + "s");
      svg.appendChild(bar2);

      var xl = document.createElementNS("http://www.w3.org/2000/svg", "text");
      xl.setAttribute("x", cx); xl.setAttribute("y", H - 10);
      xl.setAttribute("text-anchor", "middle");
      xl.setAttribute("fill", "#94a3b8");
      xl.setAttribute("font-size", "11");
      xl.textContent = day;
      svg.appendChild(xl);
    });

    host.appendChild(svg);
  }

  /* ---------- Bed occupancy ---------- */
  function renderOccupancy() {
    var occupied = 0, total = 0;
    var list = el("wardList");
    DATA.wards.forEach(function (w) {
      occupied += w.occupied; total += w.total;
      var row = h("div", "ward");
      var pct = Math.round((w.occupied / w.total) * 100);
      var top = h("div", "ward-top");
      top.appendChild(h("span", null, w.name + " — " + w.occupied + "/" + w.total));
      top.appendChild(h("span", "pct", pct + "%"));
      var bar = h("div", "bar" + (pct >= 90 ? " high" : ""));
      var fill = document.createElement("i");
      fill.style.width = "0%";
      bar.appendChild(fill);
      row.appendChild(top); row.appendChild(bar);
      row.classList.add("anim");
      row.style.setProperty("--i", (i * 0.08) + "s");
      list.appendChild(row);
      (function (f, p) {
        requestAnimationFrame(function () {
          requestAnimationFrame(function () { f.style.width = p + "%"; });
        });
      })(fill, pct);
    });
    var pctAll = Math.round((occupied / total) * 100);
    el("bedsOccupied").textContent = occupied;
    el("bedsTotal").textContent = total;
    el("occupancyPill").textContent = pctAll + "%";
  }

  /* ---------- Revenue donut ---------- */
  function renderDonut() {
    var total = DATA.revenue.reduce(function (s, r) { return s + r.value; }, 0);
    var colors = ["#0ea5e9", "#38bdf8", "#60a5fa", "#7dd3fc"];
    var R = 72, r = 46, cx = 85, cy = 85;
    var svgNS = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 170 170");

    var angle = -Math.PI / 2;
    DATA.revenue.forEach(function (seg, i) {
      var frac = seg.value / total;
      var a2 = angle + frac * Math.PI * 2;
      var large = frac > 0.5 ? 1 : 0;
      var p1 = polar(cx, cy, R, angle);
      var p2 = polar(cx, cy, R, a2);
      var p3 = polar(cx, cy, r, a2);
      var p4 = polar(cx, cy, r, angle);
      var d = "M" + p1 + " A" + R + "," + R + " 0 " + large + " 1 " + p2 +
              " L" + p3 + " A" + r + "," + r + " 0 " + large + " 0 " + p4 + " Z";
      var path = document.createElementNS(svgNS, "path");
      path.setAttribute("d", d);
      path.setAttribute("fill", colors[i]);
      path.classList.add("donut-seg");
      path.style.setProperty("--d", (i * 0.1) + "s");
      svg.appendChild(path);
      angle = a2;
    });
    var center = document.createElementNS(svgNS, "text");
    center.setAttribute("x", cx); center.setAttribute("y", cy - 6);
    center.setAttribute("text-anchor", "middle");
    center.setAttribute("fill", "#0f172a");
    center.setAttribute("font-size", "15");
    center.setAttribute("font-weight", "700");
    center.classList.add("donut-center");
    center.textContent = "PKR " + (total / 1000).toFixed(1) + "M";
    svg.appendChild(center);
    var center2 = document.createElementNS(svgNS, "text");
    center2.setAttribute("x", cx); center2.setAttribute("y", cy + 12);
    center2.setAttribute("text-anchor", "middle");
    center2.setAttribute("fill", "#64748b");
    center2.setAttribute("font-size", "9.5");
    center2.classList.add("donut-center");
    center2.style.setProperty("animation-delay", "0.65s");
    center2.textContent = "TODAY";
    svg.appendChild(center2);

    el("donutChart").appendChild(svg);

    var legend = el("donutLegend");
    DATA.revenue.forEach(function (seg, i) {
      var li = h("li");
      li.appendChild(h("i", "dot")).style.background = colors[i];
      li.appendChild(h("span", null, seg.name));
      li.appendChild(h("span", "amt", "PKR " + seg.value + "K"));
      legend.appendChild(li);
    });
  }

  function polar(cx, cy, radius, angle) {
    return (cx + radius * Math.cos(angle)).toFixed(2) + "," + (cy + radius * Math.sin(angle)).toFixed(2);
  }

  /* ---------- Patient table + search ---------- */
  function renderPatients(filter) {
    var tbody = el("patientTable").querySelector("tbody");
    tbody.textContent = "";
    var q = (filter || "").trim().toLowerCase();
    var shown = 0;
    DATA.patients.forEach(function (p) {
      if (q && (p.mrn + " " + p.name + " " + p.dept + " " + p.doctor).toLowerCase().indexOf(q) === -1) return;
      var tr = document.createElement("tr");
      tr.classList.add("anim");
      tr.style.setProperty("--i", (shown * 0.05) + "s");
      tr.appendChild(h("td", "mrn", p.mrn));
      tr.appendChild(h("td", "patient-cell", p.name));
      tr.appendChild(h("td", "muted-cell", p.dept));
      tr.appendChild(h("td", "muted-cell", p.doctor));
      var td = h("td");
      td.appendChild(h("span", "tag " + p.status, STATUS_LABEL[p.status]));
      tr.appendChild(td);
      tbody.appendChild(tr);
      shown++;
    });
    el("emptyRow").hidden = shown > 0;
  }

  /* ---------- Appointments ---------- */
  function renderAppts() {
    var list = el("apptList");
    DATA.appts.forEach(function (a) {
      var li = h("li", "appt-item anim");
      li.style.setProperty("--i", (i * 0.06) + "s");
      li.appendChild(h("span", "appt-time", a.time));
      var meta = h("div", "appt-meta");
      meta.appendChild(h("span", "appt-patient", a.patient));
      meta.appendChild(h("span", "appt-doctor", a.doctor));
      li.appendChild(meta);
      list.appendChild(li);
    });
  }

  /* ---------- Date ---------- */
  function renderDate() {
    var d = new Date();
    var months = ["January", "February", "March", "April", "May", "June",
                  "July", "August", "September", "October", "November", "December"];
    var days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    el("pageDate").textContent = days[d.getDay()] + ", " + d.getDate() + " " + months[d.getMonth()] + " " + d.getFullYear();
  }

  /* ---------- Boot ---------- */
  function boot() {
    document.body.classList.add("js-anim");
    renderDate();
    renderKpis();
    renderFlowChart();
    renderOccupancy();
    renderDonut();
    renderPatients();
    renderAppts();
    el("searchInput").addEventListener("input", function (e) {
      renderPatients(e.target.value);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
