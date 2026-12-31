---
name: "Drafting Desk — System Design Assessment"
description: "A crisp, engineering-notebook design system pairing paper-ground monochrome teal ink, bracketed monospace metadata, and riveted blueprint cells."
---

## Overview

Drafting Desk is designed for software engineers and CS students practicing system design through focused topic drills and interactive assessments. The interface evokes an architectural engineering notebook: a bright paper ground, deep teal drafting ink for primary actions and display headers, and continuous 1px structural guide rails with tiny square intersection rivets. Every element prioritizes scannability, calm concentration, and zero decorative clutter.

Default color mode: **Light mode** (paper ground).

## Colors

The palette uses a single deep engineering teal ink (`#0B5D5D` / `#004444`) on a crisp `#FCFCFC` paper ground, paired with `#141B2B` charcoal ink for body copy and navigation. Subtle cool-grey hairline rules (`#BEC8C8`) and recessed blueprint cells (`#F3F6F6`) structure the workspace without drop shadows. Functional status colors (`success`, `warning`, `error`) are reserved strictly for quiz answer feedback and validation states.

```yaml
colors:
  primary: "#004444"
  on-primary: "#FFFFFF"
  primary-container: "#0B5D5D"
  on-primary-container: "#F1FFFE"
  secondary: "#4A6362"
  on-secondary: "#FFFFFF"
  secondary-container: "#DBF6F5"
  on-secondary-container: "#1C3434"
  background: "#FCFCFC"
  on-background: "#141B2B"
  surface: "#FCFCFC"
  surface-container-lowest: "#FFFFFF"
  surface-container-low: "#F3F6F6"
  surface-container: "#E9EEEE"
  surface-container-high: "#DCE4E4"
  on-surface: "#141B2B"
  on-surface-variant: "#3F4948"
  outline: "#6F7978"
  outline-variant: "#BEC8C8"
  success: "#15803D"
  on-success: "#FFFFFF"
  success-container: "#DCFCE7"
  on-success-container: "#14532D"
  warning: "#B45309"
  on-warning: "#FFFFFF"
  warning-container: "#FEF3C7"
  on-warning-container: "#78350F"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  error-container: "#FFDAD6"
  on-error-container: "#93000A"
```

## Typography

Display titles use **EB Garamond** for editorial authority, **Space Mono** renders bracketed uppercase metadata (`[Q 01 / 10]`, `[CACHING]`, `[30S]`), and **Commissioner** provides high-legibility humanist sans-serif typography for question stems, answer options, and rationales.

```yaml
typography:
  display-lg:
    fontFamily: "EB Garamond"
    fontSize: 44px
    fontWeight: 500
    lineHeight: 48px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "EB Garamond"
    fontSize: 32px
    fontWeight: 500
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "EB Garamond"
    fontSize: 34px
    fontWeight: 500
    lineHeight: 40px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "EB Garamond"
    fontSize: 26px
    fontWeight: 500
    lineHeight: 32px
    letterSpacing: 0px
  headline-sm:
    fontFamily: "Commissioner"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Commissioner"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Commissioner"
    fontSize: 17px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  body-md:
    fontFamily: "Commissioner"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  mono-sm:
    fontFamily: "Space Mono"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.6px
```

## Layout & Spacing

The desktop workspace uses a **Framed Blueprint Board With Sidebar Rail** inside a centered 1280px max-width frame bounded by continuous 1px vertical outer guide rails. Below the full-width opening header band, an asymmetric 4:8 grid splits the narrow topic-drill control rail on the left from the active quiz stage on the right. On mobile (`<= 390px`), the outer rails narrow to 12px insets and the topic rail collapses into a horizontal bar above the active question.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy is strictly flat and architectural — **zero drop shadows** anywhere. Depth is communicated through crisp 1px solid and dashed hairline dividers (`outline-variant`), tiny 5px square intersection rivets at structural rail crossings, and subtle tonal steps from `surface` (`#FCFCFC`) to `surface-container-low` (`#F3F6F6`) and `surface-container` (`#E9EEEE`).

## Shapes

Corners are sharp and technical (`0px` to `2px` default) to reinforce the drafting-sheet and index-card metaphor. Only compact status indicators use `full` pill radii when needed.

```yaml
rounded:
  none: 0px
  sm: 2px
  DEFAULT: 2px
  md: 4px
  lg: 6px
  full: 9999px
```

## Motion & Micro-interaction

Interactions are crisp and immediate, like snapping a drafting scale into place. Option hover and selection states resolve in 100ms; rationale drawers and study-mode reveals settle in 200ms with zero bounce.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Direct, analytical, and encouraging — like a senior staff engineer running a calm study session. Avoid gamified hype ("Awesome!", "Streak!", "Level up!").
- **Capitalisation:** Sentence case for headings, questions, and buttons; uppercase monospace for bracketed metadata tags (`[CACHING]`, `[30 SEC]`).
- **Terminology:** Use "Topic drill", "Question", "Rationale", and "Study mode" consistently.
- **Button labels:** Action-oriented verb phrases (`Start Caching Drill`, `Check Answer`, `Reveal All Answers`, `Next Question`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Radio** → `@components/radio.html` — `radio-standard`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
