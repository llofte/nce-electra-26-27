---
name: cheer-scoring-system
description: RS/PS/ES definitions, 3 score sources (Varsity link / division PDF / private scoresheet), category D/E/DOD/MAX structure, judge comment mapping
metadata:
  type: project
---

# Cheerleading Scoring System

## Score Fields
- **RS** = Raw Score: sum of all category D + E scores + bonuses
- **DED** = Deductions: penalties subtracted at performance level
- **PS** = Performance Score: RS × 2 − DED
- **ES** = Event Score: final ranking score combining both days (formula TBD). Same value shown on both day rows. Not available until Day 2 is complete.

## Categories & Sub-scores — L2 Senior Small

Confirmed max values. Source of truth is `/Users/llofte/Desktop/Cheer Dashboard/Cheer Scoring Reference.csv`.

| Category | App ID | d_of | e_of | dod.of | max.of | of (total) |
|----------|--------|------|------|--------|--------|------------|
| Stunts   | stunts | 4.5  | 4.0  | 0.8    | 0.7    | 10.0       |
| Pyramid  | pyramid| 4.0  | 4.0  | —      | —      | 8.0        |
| Tosses   | tosses | 2.0  | 2.0  | —      | —      | 4.0        |
| Standing Tumbling | st | 3.0 | 4.0 | 1.0  | —      | 8.0        |
| Running Tumbling  | rt | 3.0 | 4.0 | 0.5  | 0.5    | 8.0        |
| Jumps    | jumps  | 2.0  | 2.0  | —      | —      | 4.0        |
| Routine Creativity | rc | 2.0 | —  | —      | —      | 2.0        |
| Formations & Transitions | ft | 2.0 | — | —  | —      | 2.0        |
| Dance    | dance  | 1.0  | 1.0  | —      | —      | 2.0        |
| Showmanship | show | 2.0 | —   | —      | —      | 2.0        |

**Max possible Raw Score = 50.0**

**"—" means the sub-score does not exist for this level/division — treat as non-existent (omit from JSON), not zero.**

DOD/MAX bonuses never have an Execution component.

## Two-Day Events
- Day 1 = Semi-Finals / Day 2 = Finals
- Rankings are based on ES, not PS

---

## The 3 Score Sources

All competitions are run under Varsity. "Aloha", "Volt Open", etc. are competition names — not separate organizations.

### Source 1 — Varsity topline link (public)
A page on tv.varsity.com or similar. Shows the division leaderboard for all teams:
- **RNK, Team, RS, DED, PS, ES** per team per day
- One URL gives everything for that division/round
- Use this to populate `COMPETITIONS[x].score`, `placement`, `of`, and `leaderboard[]` rows

### Source 2 — Division Averages PDF (public, linked from Source 1)
A PDF linked directly from the Varsity page. Shows sub-category scores for **every team** in the division:
- All D, E, DOD, MAX values per category per team
- Use this to populate `categories[]` scores for the leaderboard teams (and Electra's `categories[]` if no private scoresheet yet)

### Source 3 — Private team scoresheet (Electra only)
A multi-page PDF shared privately by the gym after each competition. Contains everything in Source 2 for Electra, plus judge-level detail and written comments.

**When Source 3 is available, use it instead of Source 2 for Electra's category scores** — it's more detailed and includes comments.

---

## Private Scoresheet Format (Source 3)

### Page 1 — Panel Summary
Every category: Max Value | D | E | Score (panel averages across all judges).
Bottom: Raw Score total, % Perfection, and summary table with RS / DED / % Perfection / Event Score.

### Pages 2+ — Per-Judge Breakdowns
3 judges, each owning different categories:

| Judge | Categories |
|-------|-----------|
| Judge 1 (Building) | Stunt, Pyramid, RC, Showmanship |
| Judge 2 (Tumbling) | ST, RT, Jumps, RC, Showmanship |
| Judge 3 (Overall)  | RC, F&T, Dance, Showmanship |

RC and Showmanship are scored by all 3 judges — panel score = average of all three. All other categories are owned by exactly one judge.

Each judge page shows:
- Category scores (D, E, Score)
- **Scoring Breakdowns**: how D and E were calculated (skill descriptions, base score, deductions like "Top Person −0.10")
- **Comments**: written judge feedback

### Comment → App field mapping

| Scoresheet section | `data.jsx` field |
|---|---|
| Judge 1 — Stunt Execution comment | `categories.stunts.notes` |
| Judge 1 — Pyramid Execution comment | `categories.pyramid.notes` |
| Judge 1 — BUILDING CREATIVITY | `sectionNotes.building` |
| Judge 2 — Standing Tumbling comment | `categories.st.notes` |
| Judge 2 — Running Tumbling comment | `categories.rt.notes` |
| Judge 2 — Jump comment | `categories.jumps.notes` |
| Judge 2 — TUMBLING CREATIVITY | `sectionNotes.tumbling` |
| Judge 3 — RC comment | `categories.rc.notes` |
| Judge 3 — F&T comment | `categories.ft.notes` |
| Judge 3 — Dance comment | `categories.dance.notes` |
| Judge 3 — Showmanship comment | `categories.show.notes` |

Toss has no comment section — omit `notes` for Toss.

### Deductions page (last page)
Table: Deduction Name | Value | # Occurrences | # Warnings | Score

- **Warning only** (Warnings > 0, Score = 0.00) → `{ type: 'warning', name, note }` in `deductionCards`
- **Actual deduction** (Score > 0.00) → `{ type: 'deduction', name, amount, note }` in `deductionCards`
- Zero occurrences + zero warnings → ignore
- The Safety Violations section below the table gives the note text for each flagged item

Possible deduction types: Athlete Fall (0.15), Major Athlete Fall (0.25), Building Bobble (0.25), Building Fall (0.75), Major Building Fall (1.25), Boundary Violation (0.05), Time Limit Violation (0.05), Building Out of Level (0.10), General Rules/Out of Level Tumbling (0.05), All Level Rules/Skill Restrictions by Division (0.50), Division Violation (5.00)
