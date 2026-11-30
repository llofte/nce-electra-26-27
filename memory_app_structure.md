---
name: cheer-app-structure
description: Electra Parent Hub — users, purpose, file locations, JSX stack, data format, Airtable migration plan
metadata:
  type: project
---

# Electra Parent Hub — App Structure

## Who it's for
- **Primary user:** Leanna (Lucy's mom)
- **Athlete:** Lucy, on team Electra, NorCal Elite All Stars, L2 Senior Small
- **Secondary users:** Lucy's teammates may use it — no accounts, no personalization for them. Lucy-specific details stay as-is.
- **No login/accounts.** Single experience for everyone.

## Purpose
Centralize a chaotic cheer season into one place. Information arrives scattered (texts, PDFs, links, screenshots) — Leanna feeds Claude the raw info and Claude updates the app. Leanna never edits data directly.

## Live site
**https://llofte.github.io/nce-electra-26-27/**
GitHub repo: llofte/nce-electra-26-27

## How updates work
- **Mac:** Leanna opens Claude Code → tells Claude what changed → Claude updates Airtable and/or pushes code to GitHub
- **iPhone:** Leanna opens Claude.ai → tells Claude what changed → Claude updates Airtable via MCP → app reflects it on next load
- Leanna never touches Airtable directly — Claude handles all reads/writes

## Project location (Mac)
`/Users/llofte/Desktop/Cheer Dashboard/Electra 2026-2027/`

## Stack
- Vanilla React (JSX via Babel CDN, no build tool)
- All source files are `.jsx` and `.css`, loaded in `index.html`
- Served locally via `serve.py` for development
- Mobile-first iOS PWA; desktop shows a phone frame
- Deployed to GitHub Pages (llofte/nce-electra-26-27)

## Key files
| File | Role |
|------|------|
| `data.jsx` | Currently hardcoded fake data — **to be replaced by Airtable fetch** |
| `app.jsx` | Root component, routing, tweaks panel |
| `screens.jsx` | HomeScreen, CalendarScreen, CompsScreen |
| `results.jsx` | ResultsScreen, ScoresheetScreen (Breakdown / Leaderboard / Compare) |
| `detail.jsx` | CompDetail screen |
| `shared.jsx` | Icons, BottomNav, date helpers (D.*), shared components |
| `styles.css` | All CSS variables and component styles |
| `index.html` | Entry point |
| `assets/` | Logos: electra-logo.png, electra-logo-black.png, electra-banner.png |
| `_check/` | UI verification screenshots — not score data |

## Data architecture (target state)
**Airtable is the live data backend.** The app fetches from Airtable at load time. `data.jsx` will become a thin fetch layer instead of hardcoded data.

Airtable MCP is connected in Claude Code (Mac) and should also be set up in Claude.ai (iPhone).

## Current data objects (for reference during migration)
- `ATHLETE` — name, team, division (no parent field — removed)
- `TEAM` — gym, location, team, division, coach, season
- `SCHEDULE` — generated array of all season events (practices, comps, travel, open gyms, Lucy's privates)
- `COMPETITIONS` — array of comp objects with full detail (status, scores, travel, itinerary, division)
- `SCORESHEETS` — map of compId → scoresheet object (categories, totals, leaderboard, notes, deductions)
- `SEASON_MONTHS` — array of month Date objects for calendar

## Scoresheet workflow (when real data arrives)
See memory_scoring_system.md for the 3 score sources and full parsing guide.

When Leanna provides a Varsity link:
→ Fetch topline (RS/DED/PS/ES per team) + division PDF (sub-category scores)
→ Update Airtable competition record + leaderboard

When Leanna provides Electra's private scoresheet PDF (screenshots):
→ Parse category scores + judge comments + deductions
→ Update Airtable with Electra's detailed scoresheet data
