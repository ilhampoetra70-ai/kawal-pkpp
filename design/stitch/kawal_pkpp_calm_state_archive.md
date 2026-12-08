---
name: "Calm State Archive"
description: "Editorial, paper-toned learning system for Indonesian civil servants (PNS) at Bawaslu, built for calm focus and zero visual noise."
---

## Overview

**Calm State Archive** is the design system for **Kawal PKPP**, a focused, directed learning application for Indonesian civil servants (PNS) in the functional role *Penata Kelola Pengawasan Pemilihan Umum* at Bawaslu.

The visual language draws from archival official documents, printed legal gazettes, and quiet editorial reading rooms. Every screen prioritizes one primary task with generous breathing room, crisp ink-tinted hairlines, and flat paper surfaces. Focus Mode removes all chrome during active study.

### Do's and Don'ts

- **Do** use warm paper (`background` `#F7F3EB`) as the page canvas and pure surface (`surface` `#FDFBF7`) for elevated cards separated by `1px` `outline` (`#E2DDD2`) hairlines.
- **Do** render all icons as crisp `1.5px` monochrome inline `<svg>` line icons; do not load or use Material Symbols or emoji as icons.
- **Do** use custom circular rubber-stamp SVG seals **only** for rank insignia and completed-unit marks (never on every list item or streak dot).
- **Do** enforce `tabular-nums` on all numbers, durations, counts, and article references.
- **Do** keep all UI copy in concise Indonesian following ASD-STE100 principles: active voice, imperative actions, 1–3 words on buttons, max 1–2 short lines on descriptions, zero exclamation marks.
- **Don't** use purple/blue gradients, neon accents, glassmorphism (`backdrop-blur`), drop shadows, cartoon mascots, sparkles, or cluttered card grids.
- **Don't** use `secondary` (`#1E4D40`), `error` (`#A63D2F`), or `accent-brass` (`#A88339`) decoratively; reserve them strictly for mastery/correct states, errors/critical deadlines, and rank seals/badges respectively.

## Colors

The palette is anchored in warm archival paper and deep ink navy, with restrained semantic accents for mastery, critical deadlines, and official rank seals.

- **Background (`#F7F3EB`) & Surface (`#FDFBF7`):** Warm paper canvas with slightly brighter pure-paper cards.
- **Primary (`#1B2230`):** Deep ink navy for primary text, active navigation, and primary action buttons.
- **Secondary (`#1E4D40`):** Deep forest green strictly for mastery and correct answer states.
- **Error (`#A63D2F`):** Brick red strictly for errors and critical deadlines.
- **Accent Brass (`#A88339`):** Muted brass gold strictly for rank seals and badges.
- **Outline (`#E2DDD2`):** Ink-tinted `1px` hairline border like a printed official form.

```yaml
colors:
  background: "#F7F3EB"
  on-background: "#1B2230"
  surface: "#FDFBF7"
  on-surface: "#1B2230"
  surface-subtle: "#F4F0E8"
  on-surface-subtle: "#404756"
  on-surface-muted: "#575E6F"
  primary: "#1B2230"
  on-primary: "#FDFBF7"
  primary-container: "#DCE2F6"
  on-primary-container: "#151C29"
  secondary: "#1E4D40"
  on-secondary: "#FFFFFF"
  secondary-container: "#C9FBE9"
  on-secondary-container: "#002018"
  error: "#A63D2F"
  on-error: "#FFFFFF"
  error-container: "#FFEDEA"
  on-error-container: "#410000"
  accent-brass: "#A88339"
  accent-brass-container: "#FFEFD7"
  on-accent-brass-container: "#271900"
  outline: "#E2DDD2"
  outline-strong: "#C9C6BF"
  highlight-sand: "#EFE4C8"
```

## Typography

**Source Serif 4** brings editorial authority to screen titles, chapter headings, and quiz questions. **IBM Plex Sans** handles all interface controls, metadata, and body copy with generous `1.6` line-height and clear tabular numerals. **IBM Plex Mono** is reserved for legal article codes when needed.

All icons use `1.5px` monochrome inline `<svg>` elements (`stroke="currentColor" stroke-width="1.5" fill="none"`). Do not load Material Symbols or any icon font.

```yaml
typography:
  headline-lg:
    fontFamily: "Source Serif 4"
    fontSize: 36px
    fontWeight: 600
    lineHeight: 44px
    letterSpacing: -0.4px
  headline-lg-mobile:
    fontFamily: "Source Serif 4"
    fontSize: 26px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.3px
  headline-md:
    fontFamily: "Source Serif 4"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.2px
  headline-sm:
    fontFamily: "Source Serif 4"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "IBM Plex Sans"
    fontSize: 17px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "IBM Plex Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  body-sm:
    fontFamily: "IBM Plex Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  label-lg:
    fontFamily: "IBM Plex Sans"
    fontSize: 15px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "IBM Plex Sans"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "IBM Plex Sans"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.8px
  mono-sm:
    fontFamily: "IBM Plex Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

A single-column mobile-first layout (`390px` base, `20px`–`24px` horizontal page padding) with generous vertical breathing room (`24px`–`32px` between major blocks). On desktop (`>= 1024px`), navigation shifts to a slim left rail (`220px`) while main study content remains centered in a focused reading column (`max-width: 640px`). All interactive targets meet a minimum `44px` height/hit area.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 20px
```

## Elevation & Depth

**Flat surfaces with hairline borders.** The interface uses zero drop shadows and zero blurs. Hierarchy comes from:
1. Paper-to-surface contrast (`#F7F3EB` canvas vs `#FDFBF7` card).
2. Crisp `1px` ink-tinted hairlines (`#E2DDD2`).
3. Generous whitespace around a single focal element per screen.

## Shapes

Crisp, understated `4px`–`6px` corners evoke printed official forms and archival index cards. Circular (`9999px`) shapes are reserved strictly for the 7-dot streak indicators, progress bar caps, and official rubber-stamp SVG seals.

```yaml
rounded:
  xs: 3px
  sm: 4px
  DEFAULT: 6px
  md: 6px
  lg: 6px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are quiet, immediate, and strictly functional. Only `opacity`, `transform`, and color properties animate; nothing bounces or loops.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

All copy is written in **Bahasa Indonesia** following **ASD-STE100** principles:

- **Tone:** Calm, authoritative, direct, respectful of civil servant workflows.
- **Sentences:** Active voice, one idea per sentence, zero fluff, zero exclamation marks.
- **Buttons:** 1–3 words maximum, imperative verb phrases (`Mulai sesi`, `Ulas`, `Lanjut`, `Buka pasal`).
- **Descriptions:** Maximum 1–2 short lines.
- **Terminology:** Consistent domain terms (`Narasi`, `Kuis`, `Kasus`, `Pasal`, `Titik lemah`, `Langkah`).
- **Numbers:** Always `tabular-nums` (`12 hari`, `Langkah 2 dari 3`, `4 soal`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
