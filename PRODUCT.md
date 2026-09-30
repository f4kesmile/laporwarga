# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Warga (pelapor)** — residents of a kelurahan, all ages including older residents, reporting mostly from their phone, often on the spot (standing next to the broken road, the overflowing drain). Job: report a neighbourhood problem quickly in everyday language and later check what happened to it.
- **Admin kelurahan (petugas)** — village office staff working on a laptop/PC. Job: see incoming reports already sorted by AI, handle the urgent ones first, update status, reply to residents, and produce recaps.

## Product Purpose

LaporWarga replaces complaints that get lost in WhatsApp groups or verbal reports to RT/RW with a recorded, trackable channel. Success means every report is recorded, the resident can see its status and the officer's response, and urgent problems reach the top of the officers' queue instead of drowning among minor ones.

## Positioning

Residents write freely without choosing a category; an AI classifier (Gemini) determines the category, urgency (tinggi/sedang/rendah), and a one-sentence summary, so officers receive a triaged queue sorted by urgency. If the AI fails, the report is still saved and can be re-analysed.

## Operating Context

- Resident flow: register/login (email+password, Google, passkey) → write report (title + story required; location and one photo ≤ 2 MB optional) → AI classifies in the background → track progress Menunggu → Diproses → Selesai (or Ditolak) → receive in-app and email notifications when status changes or an officer replies. Reports can be edited/deleted only while "Menunggu".
- Officer flow: admin dashboard (counts, trend, per-category, per-urgency, urgent queue, activity) → filtered report list sorted by urgency → per-report follow-up (change status, correct AI category/urgency, reply, re-run AI) → CSV export for monthly recap. Master data (categories, users) is managed in the same admin panel (/admin/kategori, /admin/pengguna).
- Installable as a PWA; drafts persist on the device while offline.
- Interface language: Bahasa Indonesia.

## Capabilities and Constraints

- Stack: Laravel 13, Inertia v3 + React 19 + TypeScript, Tailwind CSS v4, Fortify (2FA, passkeys, email verification), Socialite (Google), MySQL.
- Fixed domain vocabulary: statuses Menunggu / Diproses / Selesai / Ditolak; urgency Tinggi / Sedang / Rendah / Belum dianalisis; six seeded categories (Jalan & Infrastruktur, Kebersihan & Sampah, Air & Drainase, Listrik & Penerangan, Keamanan & Ketertiban, Lainnya).
- Pagination 10 per page; report form must stay at two required fields.
- Undecided: the real kelurahan name and any official logo.

## Brand Commitments

- Name: **LaporWarga**.
- Voice: friendly and easy — approachable, never intimidating; anyone, including older residents, should feel able to report. Plain Indonesian, no bureaucratic jargon.
- User-stated binding requirements: must not look AI-generated/generic; Apple-inspired restraint with glass used sparingly; light and dark mode; a real colour identity with purple/violet; responsive across phone, tablet, and desktop; clearly readable sans-serif typography.

## Evidence on Hand

- Demo data only (seeded: 10 users, 40 reports, histories, responses, notifications). Demo accounts warga@demo.test / admin@demo.test.
- Source documents: `Analisis Sistem — LaporWarga Sistem Pengaduan Warga Berbasis AI.md`, `Mockup UI LaporWarga.pdf`.
- No real kelurahan, testimonials, partner logos, usage statistics, or press exist; public stats on the landing page come from the live database and must never be fabricated.

## Product Principles

1. Reporting must feel effortless on a phone: few fields, plain language, no category choice.
2. Status is always visible — a resident should never wonder whether anyone read their report.
3. Urgent first: the officer's view is ordered by urgency, not arrival.
4. AI assists, humans decide: officers can correct every AI output, and AI failure never loses a report.
5. Trustworthy with personal data: public pages show only aggregates.

## Accessibility & Inclusion

Target WCAG 2.1 AA. Older residents: comfortable text sizes, large touch targets, strong contrast in both themes, meaning never carried by colour alone (status/urgency always have text), reduced-motion respected.

## Project Context

Built as a university course project (UTS/UAS demos to a lecturer) and intended to be deployable for a real kelurahan afterwards.
