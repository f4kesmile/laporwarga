---
name: LaporWarga
description: Every neighbourhood report is a numbered queue ticket that gets called, most urgent first.
colors:
  paper: "#f4f3f8"
  ticket-white: "#ffffff"
  paper-2: "#eceaf3"
  paper-3: "#e1deec"
  ink: "#16131f"
  ink-2: "#3d3950"
  mute: "#625e76"
  line: "#e1deeb"
  line-strong: "#c9c5d8"
  stamp-violet: "#5b32e0"
  stamp-violet-hover: "#4c26c9"
  stamp-violet-ink: "#ffffff"
  stamp-violet-soft: "#ece6ff"
  stamp-violet-text: "#4a22c9"
  alarm-coral: "#d93a1e"
  alarm-coral-soft: "#ffe8e2"
  caution-amber: "#8a5300"
  caution-amber-soft: "#fff0d6"
  done-green: "#1b7446"
  done-green-soft: "#e1f4e9"
  board: "#16131f"
  board-ink: "#f3f1fb"
  board-mute: "#aaa4c0"
  board-lit: "#b8a5ff"
  board-line: "#2d2940"
  chart-amber: "#b25e00"
  chart-teal: "#1f6f9e"
typography:
  display:
    fontFamily: "Atkinson Hyperlegible Next Variable, Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "56px"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.03em"
  headline-lg:
    fontFamily: "Atkinson Hyperlegible Next Variable, Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Atkinson Hyperlegible Next Variable, Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.03em"
  heading-sm:
    fontFamily: "Atkinson Hyperlegible Next Variable, Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 700
    lineHeight: 1.375
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Atkinson Hyperlegible Next Variable, Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.375
  title-sm:
    fontFamily: "Atkinson Hyperlegible Next Variable, Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.375
  body-lg:
    fontFamily: "Atkinson Hyperlegible Next Variable, Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.7
  body:
    fontFamily: "Atkinson Hyperlegible Next Variable, Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "tnum"
  label:
    fontFamily: "Atkinson Hyperlegible Next Variable, Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 600
  meta:
    fontFamily: "Atkinson Hyperlegible Next Variable, Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
  caption:
    fontFamily: "Atkinson Hyperlegible Next Variable, Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 600
  label-sm:
    fontFamily: "Atkinson Hyperlegible Next Variable, Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
  numeral-board:
    fontFamily: "Atkinson Hyperlegible Mono, ui-monospace, SF Mono, Menlo, monospace"
    fontSize: "72px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.02em"
  numeral-hero:
    fontFamily: "Atkinson Hyperlegible Mono, ui-monospace, SF Mono, Menlo, monospace"
    fontSize: "56px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.02em"
  numeral-lg:
    fontFamily: "Atkinson Hyperlegible Mono, ui-monospace, SF Mono, Menlo, monospace"
    fontSize: "40px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.02em"
  numeral:
    fontFamily: "Atkinson Hyperlegible Mono, ui-monospace, SF Mono, Menlo, monospace"
    fontSize: "32px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.02em"
  numeral-sm:
    fontFamily: "Atkinson Hyperlegible Mono, ui-monospace, SF Mono, Menlo, monospace"
    fontSize: "18px"
    fontWeight: 700
  stamp:
    fontFamily: "Atkinson Hyperlegible Mono, ui-monospace, SF Mono, Menlo, monospace"
    fontSize: "13px"
    fontWeight: 700
    letterSpacing: "0.08em"
rounded:
  tag: "6px"
  stamp: "8px"
  control: "12px"
  bubble: "16px"
  ticket: "18px"
  pill: "999px"
spacing:
  gutter: "16px"
  gutter-wide: "24px"
  ticket-inset: "20px"
  board-inset: "32px"
components:
  button-primary:
    backgroundColor: "{colors.stamp-violet}"
    textColor: "{colors.stamp-violet-ink}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.stamp-violet-hover}"
  button-outline:
    backgroundColor: "{colors.ticket-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "44px"
  button-secondary:
    backgroundColor: "{colors.paper-2}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "44px"
  button-ghost:
    textColor: "{colors.stamp-violet-text}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "44px"
  button-danger:
    backgroundColor: "{colors.alarm-coral-soft}"
    textColor: "{colors.alarm-coral}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "44px"
  input:
    backgroundColor: "{colors.ticket-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 16px"
  ticket:
    backgroundColor: "{colors.ticket-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.ticket}"
    padding: "{spacing.ticket-inset}"
  stamp:
    textColor: "{colors.stamp-violet-text}"
    typography: "{typography.stamp}"
    rounded: "{rounded.stamp}"
    padding: "4px 10px"
  category-tag:
    backgroundColor: "{colors.paper-2}"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.tag}"
    padding: "2px 8px"
  calling-board:
    backgroundColor: "{colors.board}"
    textColor: "{colors.board-ink}"
    rounded: "{rounded.ticket}"
    padding: "{spacing.board-inset}"
---

# Design System: LaporWarga

## Overview

**Creative North Star: "Karcis Antrean"**

Every report is a numbered queue ticket. The resident holds a slip of thermal-white paper with a big mono number, a title, a dotted tear line with two notches, and a violet rubber stamp that records where the report stands. The officer works from the calling board: a dark panel where the next number glows and the rest of the queue dims row by row below it. The whole interface is built from these two objects, the paper ticket and the calling board, set on a cool lavender-grey ground.

The system is calm and legible. Atkinson Hyperlegible, designed for low-vision readers, carries every word and every number, and nothing is smaller than 12px. There is one colour of identity, a stamp violet, and it is spent sparingly: it fills the one primary action on a screen and inks the stamps and the in-progress marks. Coral is the alarm colour. Light mode is paper under daylight; dark mode is the same world with the lights down, deep ink ground and violet numerals, so the calling board feels at home in both.

Depth comes from paper, not from chrome. Tickets sit on soft, low shadows. Glass appears only where a ticket machine has acrylic: the sticky top bars and the phone tab bar. Motion has one authored moment, the machine printing a ticket that the AI sorts and stamps, and everything else is short and functional. Reduced motion collapses all of it.

**Key Characteristics:**
- Two signature objects: the paper ticket (torn serrated bottom, dotted perforation with notches, rotated stamp) and the always-dark calling board.
- One violet, used as fill only on the single primary action per screen.
- Status is shown by shape plus text (ring, half, filled check, cross), never by hue alone.
- Numbers are always set in Atkinson Hyperlegible Mono with tabular figures.
- Light and dark themes share every token name; only values change.

## Colors

A cool lavender-grey paper world with near-black violet ink, one stamp violet for identity, and a small set of traffic signals for meaning.

### Primary
- **Stamp Violet** (`stamp-violet`): the ink of the rubber stamp. Filled only on the single primary action per screen (Buat laporan, Kirim laporan, Simpan) and on the "Sekarang" marker of the status rail. Hover deepens to Stamp Violet Hover. The dark theme lifts it to a luminous lavender (#a38bff, hover #b8a5ff) with dark ink text (#150f2b).
- **Stamp Violet Text** (`stamp-violet-text`): violet at text weight for stamps, links, ghost buttons, the "Diproses" status, and AI-in-progress. Dark theme #bba9ff.
- **Stamp Violet Soft** (`stamp-violet-soft`): the input focus halo, text selection, and ghost-button hover wash. Dark theme #2a2150.

### Secondary
- **Alarm Coral** (`alarm-coral`) with **Alarm Coral Soft**: trouble only. Urgency "tinggi", the "Ditolak" status and stamp, form errors, failed AI analysis, and the destructive button. Dark theme #ff8a6e on #3b1f1b.
- **Caution Amber** (`caution-amber`) with soft: urgency "sedang" and the unverified-email banner. Dark theme #f2b85a on #352817.
- **Done Green** (`done-green`) with soft: urgency "rendah", the "Selesai" status and stamp, AI analysis done. Dark theme #6fd7a0 on #16301f.

### Tertiary
- **Chart Amber / Chart Teal** (`chart-amber`, `chart-teal`): the two series of the admin trend chart (reports in, reports resolved), validated against each theme's surface. Dark theme #c27a26 / #4e9ccb. Used only in charts.

### Neutral
- **Paper** (`paper`): the page ground. Dark theme #0f0d18.
- **Ticket White** (`ticket-white`): tickets, inputs, outline buttons, chat bubbles. Dark theme #1a1727.
- **Paper 2 / Paper 3** (`paper-2`, `paper-3`): category tags, secondary buttons, the ticket-machine body. Dark theme #231f33 / #2d2841.
- **Ink** (`ink`): headings, ticket numbers, body text. Dark theme #f3f1fb.
- **Ink 2** (`ink-2`): secondary text and the "Menunggu" status. Dark theme #cfcae0.
- **Mute** (`mute`): metadata, hints, placeholders, inactive nav. Dark theme #a19bb8.
- **Line / Line Strong** (`line`, `line-strong`): hairlines, bar borders, input strokes, perforation dots, the ruled tops of admin panels. Dark theme #2d2940 / #423c5a.
- **Board family** (`board`, `board-ink`, `board-mute`, `board-lit`, `board-line`): the calling board. The board ground goes darker still in dark theme (#08070d, line #25213a, mute #9b95b3); board ink and lit numerals stay the same.

### Named Rules
**The One Stamp Rule.** Violet is a fill on exactly one action per screen. Everywhere else it appears as ink: stamps, links, the in-progress mark. If two violet-filled buttons are visible at once, one of them is wrong.

**The Coral Means Trouble Rule.** Coral marks urgency "tinggi", rejection, errors, and destruction. It is never decoration and never a brand accent.

**The Board Stays Dark Rule.** The calling board is dark in both themes. It never inverts to a light panel.

## Typography

**Display Font:** Atkinson Hyperlegible Next (variable, self-hosted via fontsource; falls back to ui-sans-serif, system-ui)
**Body Font:** Atkinson Hyperlegible Next
**Label/Mono Font:** Atkinson Hyperlegible Mono 500/700 (self-hosted; falls back to ui-monospace, SF Mono, Menlo)

**Character:** One humanist family built for low-vision legibility, used at heavy weight and tight tracking for headlines, with its mono sibling as the calling-board numeral. Friendly, plain, and impossible to misread.

The whole interface uses one fixed ramp of twelve sizes: **12, 13, 14, 15, 16, 18, 20, 24, 32, 40, 56, 72px**. Every size in the build is one of these steps; responsive changes jump between adjacent steps rather than introducing in-between values.

### Hierarchy
- **Display** (700, 56px, line-height 1.05, -0.03em): the landing hero and the auth-side headline at their widest; they start at 40px on phones. One per page, balanced wrap.
- **Headline Large** (700, 40px, 1.05, -0.03em): landing section heads and page greetings from 640px up.
- **Headline** (700, 32px, 1.05, -0.03em): the same heads on phones; auth-card titles. Section heads are held to 18 to 22ch.
- **Heading Small** (700, 24px): error and offline titles; the calling-board title from 640px.
- **Title** (700, 20px, 1.375): hero ticket titles, panel and section heads, board title on phones.
- **Title Small** (700, 18px, 1.375): ticket and list-row titles, admin panel heads, landing step titles, the wordmark.
- **Body Large** (400, 18px, 1.7): lead paragraphs and the full text of a report, held to 48 to 65ch.
- **Body** (400, 16px, 1.5, tabular figures): all running text. Inputs stay at 16px so phones never zoom.
- **Label** (600, 15px): form labels, nav links, button text at md size.
- **Meta** (400 or 600, 14px): badges, hints, errors, metadata, small buttons.
- **Caption** (600, 13px): ticket header labels and ticket dates (dates in mono 500).
- **Label Small** (600, 12px): tab-bar labels, unread counters, the "Baru" chip. This is the floor.
- **Numeral** (Mono 700, line-height 1, -0.02em): 32px on a ticket card; 40px on phones for the hero ticket, landing board, and ticket-machine slip; 56px for the hero ticket and landing board from 640px and the calling board on phones; 72px for the calling board from 640px and error codes. 18px (Numeral Small) for numbers in list rows and the board queue.
- **Stamp** (Mono 700, 13px, 0.08em, uppercase): the status stamp only.

### Named Rules
**The Mono Numeral Rule.** Every ticket number, count, date on a ticket, and badge counter is set in Atkinson Hyperlegible Mono. Words stay in the sans.

**The Twelve Steps Rule.** Type sizes come only from the ramp (12, 13, 14, 15, 16, 18, 20, 24, 32, 40, 56, 72px). A new size means the ramp is being changed, not extended.

**The Stamp Is the Only Capitals Rule.** Uppercase with open tracking belongs to the stamp. Headings, labels, and section heads are sentence case.

## Layout

A single centred column per role. The resident app sits in a 1024px container (max-w-5xl) with 16px gutters on phones and 24px from 640px up; the landing widens to 1152px. The officer app is full width beside a sidebar, with 16px / 24px / 40px gutters. Top bars are 64px tall and sticky.

Below 768px the resident's navigation moves to a fixed four-slot glass tab bar at the bottom (with safe-area padding); the create slot carries the violet fill. From 768px up the tab bar disappears and navigation moves into the top bar, where "Buat laporan" becomes an outline button. The landing hero splits text left and ticket machine right from 1024px.

Spacing is generous and uneven by intent: tickets are padded 20px, the board 20px on phones and 32px from 640px, and sections are separated by open space and hairline rules rather than boxes. Admin panels are ruled sections (a strong top line and 20px of air), not cards.

## Elevation & Depth

A hybrid of soft paper shadows and tonal layers. Tickets and bubbles rest on a low, diffuse shadow; the calling board, toasts, menus, and the ticket machine lift one step higher. Dark theme swaps both shadows for a faint inner top highlight plus a deeper, blacker drop. Glass (72% paper, 18px blur, 160% saturation) exists only on the sticky top bars and the phone tab bar. The primary button carries a small violet under-glow that disappears on press, like a physical key.

### Shadow Vocabulary
- **Ticket** (`0 1px 1px rgb(22 19 31 / 0.04), 0 6px 18px -8px rgb(22 19 31 / 0.14)`): resting paper. Tickets, reply bubbles.
- **Lift** (`0 2px 4px rgb(22 19 31 / 0.05), 0 18px 40px -16px rgb(22 19 31 / 0.22)`): the calling board, toasts, popovers, the ticket machine.
- **Key glow** (`0 2px 6px -2px rgb(91 50 224 / 0.45)`): primary button only; removed on active.

### Named Rules
**The Acrylic Cover Rule.** Glass is the ticket machine's acrylic cover: top bars and the phone tab bar only. No glass cards, glass modals, or glass panels.

## Shapes

Softly rounded, never pill-shaped for surfaces. Controls and buttons use 12px corners; tickets and the board use 18px; tags 6px; stamps 8px. Reply bubbles use 16px with a clipped 6px top-left corner pointing at the speaker. Full circles are reserved for avatars, dots, counters, and the status-rail stations.

The ticket's silhouette is the recurring form: a serrated bottom edge (14px teeth cut by a conic-gradient mask, alpha only, drawn with the ink token) and a dotted 2px perforation with two 22px half-circle notches punched into the sides, filled with the ground colour behind the ticket. The stamp sits rotated -7 degrees with a solid 2px border and a dashed outer ring.

## Components

### Buttons
Ticket-machine keys: firm, rounded, and they press down.
- **Shape:** gently rounded (12px); heights 36px / 44px / 52px for sm / md / lg.
- **Primary:** Stamp Violet fill, white text, 600 weight, 20px side padding at md, with the key glow. One per screen.
- **Hover / Focus / Active:** hover deepens the violet; active drops 1px and loses the glow; focus shows the global 3px violet ring (55% mix) at 2px offset. Disabled at 45% opacity. An optional trailing chevron nudges 2px right on hover.
- **Outline:** white surface with a 1px Line Strong ring that darkens toward ink on hover. The desktop "Buat laporan" in the top bar uses this so the page's own primary action keeps the violet.
- **Secondary:** Paper 2 fill, ink text. **Ghost:** violet text, violet-soft wash on hover. **Dark:** ink fill, paper text. **Danger:** coral-soft fill, coral text.

### Chips
- **Category tag:** Paper 2 fill, Ink 2 text, 6px corners, 14px semibold. Neutral by design: categories carry no colour.
- **Urgency badge:** three rising signal bars (filled count = level) plus the word, in coral / amber / green / mute.
- **Status badge:** the StatusMark glyph plus the word, in Ink 2 (Menunggu), violet (Diproses), green (Selesai), coral (Ditolak).

### Cards / Containers
- **Corner Style:** 18px (tickets, board).
- **Background:** Ticket White on Paper; Board on either theme.
- **Shadow Strategy:** Ticket shadow at rest, Lift for the board (see Elevation & Depth).
- **Border:** none on tickets; the board divides rows with Board Line.
- **Internal Padding:** 20px (tickets), 20px to 32px (board).

### Inputs / Fields
- **Style:** Ticket White fill, 1px Line Strong stroke, 12px corners, 16px side padding, 16px text; label above in 15px semibold ink, optional fields marked "(boleh dikosongkan)" in mute.
- **Focus:** stroke turns violet with a 4px violet-soft halo; no outline ring.
- **Error / Disabled:** coral stroke with a 4px coral-soft halo, applied only after interaction (user-invalid) or from the server; the message sits below in 14px semibold coral with an alert icon.

### Navigation
- **Top bar:** 64px sticky glass bar with a bottom hairline; wordmark left, 15px semibold links (mute, ink when active, no underline or pill), menus right. On the landing the bar is transparent until scrolled.
- **Phone tab bar:** fixed glass bar, four slots, 22px icons with 12px labels; active items go ink with a heavier stroke; the create slot is a violet-filled 48x32px key; unread counts sit as small ink counters (12px mono, paper text) on the icon. Unread is not trouble, so counters are never coral.

### Ticket (signature)
The report object. Header row with a 13px label and a mono date, a mono number (32px, or 40px to 56px as the hero), a bold title (18px, or 20px as the hero), an optional location with a pin icon, the perforation, then a footer row with category and urgency on the left and the rotated stamp on the right. The serrated bottom is on by default. Other reports appear below the hero as smaller tickets (stubs).

### Stamp (signature)
Mono 13px uppercase status word with its StatusMark, 2px solid border plus a dashed outer ring, rotated -7 degrees, in violet (Menunggu, Diproses), green (Selesai), or coral (Ditolak). It lands with a spring (from 1.6x scale and -14 degrees, stiffness 520, damping 22) whenever it first renders or the status changes.

### Status Rail (signature)
A 4px track with three stations (Menunggu, Diproses, Selesai). The filled violet segment and a violet "Sekarang" marker glide to the current station over 0.8s on the expo ease; the marker stays inside the track edges. Rejection turns the marker coral-soft and reads "Ditolak".

### Calling Board (signature)
Always dark. A 14px meta line in Board Mute, the next number huge in Board Lit mono (56px to 72px), the title in 20px to 24px bold, then the rest of the queue as rows (mono number, title, urgency, status) whose opacity steps down from 90% to 55% so urgency reads as position and brightness.

## Do's and Don'ts

### Do:
- **Do** build new report surfaces from the ticket: white paper, 18px corners, mono number, perforation, stamp.
- **Do** keep exactly one violet-filled action per screen; demote competing actions to outline, secondary, or ghost.
- **Do** pair every status and urgency colour with its shape (StatusMark, signal bars) and its word.
- **Do** set every ticket number and count in Atkinson Hyperlegible Mono with tabular figures.
- **Do** define colours through the shared custom properties so both themes follow; never hardcode a hex in a component.
- **Do** pick every text size from the twelve-step ramp; body and inputs at 16px, labels at 14 to 15px, never below 12px.
- **Do** collapse all animation under prefers-reduced-motion.

### Don't:
- **Don't** use glass anywhere except the top bars and the phone tab bar.
- **Don't** make the calling board light in the light theme.
- **Don't** use coral for anything that is not urgent, rejected, an error, or destructive; unread counters and "new" chips are ink.
- **Don't** give categories colours; the tag stays neutral.
- **Don't** box admin panels in cards; separate them with a strong top rule and space.
- **Don't** set headings or labels in uppercase; capitals belong to the stamp.
- **Don't** add hard offset shadows, gradient fills, or decorative blobs; depth is soft paper shadow only.
