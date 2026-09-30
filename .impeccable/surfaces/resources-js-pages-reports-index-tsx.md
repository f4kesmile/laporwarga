---
version: 1
slug: "resources-js-pages-reports-index-tsx"
primary_target: "resources/js/pages/reports/index.tsx"
related_targets: ["resources/js/pages/welcome.tsx","resources/js/pages/admin/dashboard.tsx","resources/css/app.css"]
---

# LaporWarga — app-wide surface brief

Scope: every Inertia page (warga, admin, auth, landing, error/offline). Mode: Operate for the app; the landing (welcome) is Persuade inside the same world.

Audience & job: residents of all ages reporting from a phone, often outdoors; officers triaging on a laptop. Constraints: two required report fields, Bahasa Indonesia, WCAG AA in both themes, light + dark with toggle, purple identity, fully responsive, never busy, never template-like, never cold or bureaucratic.

## Direction contract

THESIS: Every report is a numbered queue ticket that gets called — the resident holds the ticket, the officer calls the most urgent first. Refuses the white-card civic dashboard and the iOS-clone list.

OWN-WORLD: Thermal-ticket white with serrated tear edges and dotted perforation; near-black ink; one violet "cap stempel" as the only brand colour, used for stamped status marks and the single primary action; coral only for urgent. Calling-board numerals in Atkinson Hyperlegible Mono; UI in Atkinson Hyperlegible Next. Dark mode is the antrean calling board: deep ink ground, numerals lit violet. Glass only on the top bar and phone tab bar, like the acrylic cover of a ticket machine.

STORY: The resident understands their report has a number and a place in line, believes someone will call it, and takes a ticket in seconds. The officer sees who is called next and why.

FIRST VIEWPORT: Phone, "Laporan saya": the latest ticket as the hero object (number huge, title, stamp), a status rail with a moving "sekarang" marker, other tickets as stubs below, one violet action "Buat laporan". Landing desktop: headline and action left; right, a ticket machine that prints a sample ticket which the AI then stamps.

FORM: Karcis Antrean — position 3 of the grounded list (re-roll round 1), seed key 5a7464b4. Signature interaction: the ticket slides out of the machine slot; the stamp lands when status changes. Raises: one coloured action per screen (hardware bench); moving "now" marker on the status rail (step row); urgency as row position and brightness on the calling board (cracktro).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
