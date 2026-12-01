# Design Brief

## Direction

Ummachi Ledger — a warm, tactile paper-ledger interface rendered in modern OKLCH, built for a mother's hands.

## Tone

Soft editorial warmth — cream parchment surfaces, cocoa ink, terracotta and leaf-green accents — because a daily ledger should feel like a trusted cloth-bound notebook, not a finance dashboard.

## Differentiation

A bilingual ledger where Malayalam leads in Fraunces display type and English whispers beneath in General Sans, with amounts set in monospace and huge tap targets — calm, readable, unmistakably personal.

## Color Palette

| Token      | OKLCH            | Role                                   |
| ---------- | ---------------- | -------------------------------------- |
| background | 0.965 0.018 78   | warm parchment canvas                  |
| foreground | 0.24 0.035 45    | deep cocoa ink text                    |
| card       | 0.995 0.006 80   | near-white raised sheet cards          |
| primary    | 0.42 0.13 32     | terracotta clay — primary actions      |
| accent     | 0.56 0.11 152    | leaf green — money in / positive       |
| muted      | 0.92 0.024 76    | soft cream fills and dividers          |

## Typography

- Display: Fraunces — Malayalam-first headings, sheet titles, app name
- Body: General Sans — English labels, body text, form hints
- Mono: JetBrains Mono — ₹ amounts and totals
- Scale: hero `text-4xl md:text-5xl font-semibold tracking-tight`, h2 `text-2xl md:text-3xl font-semibold`, label `text-base font-medium`, body `text-lg leading-relaxed`

## Elevation & Depth

Flat parchment base with raised near-white cards; hierarchy via `shadow-subtle` on resting cards and `shadow-elevated` on the pinned summary bar and primary button, never glow.

## Structural Zones

| Zone    | Background        | Border     | Notes                                          |
| ------- | ----------------- | ---------- | ---------------------------------------------- |
| Header  | bg-card           | border-b   | app name + warm greeting, shadow-subtle        |
| Content | bg-background     | —          | bg-warm-glow top wash, cards on cream          |
| Summary | bg-card           | border-t   | pinned totals bar, shadow-elevated, sticky     |

## Spacing & Rhythm

Mobile-first with generous 20–24px section gaps, 16px card padding, 12px micro-spacing; one clear action per screen with lots of breathing room.

## Component Patterns

- Buttons: full-width pill (rounded-full), min-h-14, terracotta primary, leaf-green for money-in, large icons + bilingual label
- Cards: rounded-2xl near-white, shadow-subtle, 16px padding, tappable whole surface
- Badges: pill chips for In (leaf) / Out (terracotta) with mono amounts

## Motion

- Entrance: fade-in-up 0.35s on list cards and forms
- Hover: transition-smooth 0.3s on buttons and cards, slight lift via shadow
- Decorative: none — restraint protects clarity

## Constraints

- Every label bilingual: Malayalam first, English beneath or beside
- Minimum 56px tap targets; body text never below 16px
- Amounts always ₹ in JetBrains Mono; no charts or cross-sheet summaries
- Zero clutter: no nested menus, hidden gestures, or jargon

## Signature Detail

The pinned ledger summary bar — a raised cream strip with three mono ₹ totals that stays in thumb reach, making the mother's numbers always visible.
