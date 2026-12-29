# hospital-software

A paperless hospital information system covering the full patient journey — registration, OPD, IPD, pharmacy, laboratory, operation theatre, billing, and discharge — plus the back office: finance and accounts, HR and payroll, and administration. Paper registers are maintained automatically by the system and printed in their original format.

This repository currently ships the **dashboard module**: a self-contained, dependency-free operations dashboard.

## Roadmap

- **Phase 1:** Registration, OPD, pharmacy, billing, discharge summary, automatic OPD and IPD registers.
- **Phase 2:** IPD and ward management, laboratory, operation theatre, remaining departmental registers.
- **Phase 3:** Finance and general ledger, HR and payroll, patient portal, appointments, management dashboards.

## Repository structure

```
hospital-software/
├── dashboard/            # Current deliverable
│   ├── index.html        # Dashboard markup
│   ├── assets/           # Logo and static assets
│   ├── css/style.css     # Theme and layout
│   └── js/app.js         # Rendering logic and placeholder data
└── README.md
```

## Running the dashboard

No build step and no dependencies. Either open `dashboard/index.html` directly in a browser, or serve the repository:

```
python3 -m http.server 8080
```

Then open `http://localhost:8080/dashboard/`.

## Design notes

- Dark operations theme, responsive down to mobile widths.
- All charts (patient flow, revenue split) are generated as inline SVG by `js/app.js`; no charting library.
- All data in `js/app.js` is placeholder content standing in for the future API.
- The layout is intentionally framework-free so it can be lifted into the production stack unchanged.
