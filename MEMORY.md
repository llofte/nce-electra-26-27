# Electra Parent Hub — Memory Index

- [App structure & context](memory_app_structure.md) — Who it's for, purpose, file locations, JSX stack, GitHub/Airtable architecture, update workflow
- [Scoring system & scoresheet format](memory_scoring_system.md) — 3 score sources (Varsity link / division PDF / private scoresheet), RS/PS/ES, category D/E/DOD/MAX, **confirmed max values table**, judge comment mapping, deduction format
- **Scoring reference spreadsheet** already exists at `/Users/llofte/Desktop/Cheer Dashboard/cheer category scores.numbers` — do NOT create a new one

## Current app status

**Live site:** llofte.github.io/nce-electra-26-27/ — pulling real Airtable data ✅

**Data is real and current as of Jun 14, 2026.** Season data fully populated. Scoresheets empty — populated after each comp.

**All changes pushed and live.** No pending local changes.

## Airtable base

**Base:** NCE Electra 2026-27 — `appEgCbsF6WqbE00L`

| Table | ID |
|---|---|
| Competitions | `tblwO8Lc3uJrLuDiy` |
| Scoresheets | `tblFAowYjjrgiJ7VV` |
| Schedule Events | `tbl0CgfVzcVa2i87k` |
| Documents | `tbl6yVDDuOw4HwYoC` |

## What's in Airtable now

**Competitions (13):** All real — NCE Showcase (Nov 22), ACP Showdown (Dec 5-6), Encore Nationals (Dec 12-13), AM Nationals (Jan 16-17), Spirit Sports GN (Jan 30-31), ATC GN (Jan 30-31), Cheersport ⭐ (Feb 13-14), Nfinity (Feb 20-21), PacWest GN (Feb 27-28), USA Super (Mar 13-14), NCA ⭐ (Mar 20-21), The Celebration (Apr 24-25), The Summit (May 1-2). All have varsityUrl. Venues: Encore + NCA (George R. Brown Convention Center), AM Nationals (San Jose Convention Center), Cheersport (Georgia World Congress Center), PacWest (Oregon Convention Center), USA Super (Anaheim Convention Center), Summit (ESPN Wide World of Sports Complex).

**Local comps (noTravel=true, no travel event generated):** NCE Showcase, American Masterpiece - Nationals.

**Encore - Nationals** has lucyItinerary populated:
- Flights: SFO→IAH Dec 11 12:33 PM (UA1387), IAH→SFO Dec 13 8:15 PM (UA1853)
- Hotel: Aloft by Marriott Houston Downtown, Dec 11–13, 0.4 miles · 8 min walk to GRB
- Return travel calendar event: Dec 13 "Travel → Home" 8:15 PM ✅

**Schedule Events:** Real data. Practices are Mon/Wed 5:30–8:30pm generated client-side; Saturday practices come from Airtable. Gym closures, Lucy events, and open gyms stored in Airtable. Practices before May 27 are cancelled. See detail below.

**Documents (1):** "NCE 2026-2027 Handbook" — `https://llofte.github.io/nce-electra-26-27/documents/handbook.pdf` — pinned.

**Scoresheets (0):** Empty — populated after each comp.

## Schedule Events — kinds & behavior

| kind | behavior |
|---|---|
| `practice` | All practices stored in Airtable — 96 Mon/Wed records (May 27, 2026–May 31, 2027) + 8 Saturday records. Time is updatable from mobile. To cancel a practice, add a `cancelled` record for that date. |
| `opengym` | Shows in calendar as "Gym" (blue dot). Used for open gyms, clinics, AND gym closures. Gym closed events use title="Gym Closed" + meta=reason |
| `lucy` | Lucy-specific events (privates, tryouts) — pink |
| `other` | Misc events — gold |
| `cancelled` | Removes the Mon/Wed client-side practice on that date. Never shown in UI |
| `comp` | Auto-generated from competitions in data.jsx — never stored in Airtable |
| `travel` | Outbound travel (day before comp) is auto-generated. **Return travel IS stored in Airtable** — title "Travel → Home", time = departure, compId = comp id |

**Gym closure dates in Airtable:** All days of each closure have an `opengym` "Gym Closed" record with the reason as meta. Cancelled records exist for each Mon/Wed within closure windows.
- Memorial Day: May 23-25, 2026
- Summer Break: Jul 1-7, 2026
- Labor Day: Sep 5-7, 2026
- Halloween: Oct 31, 2026
- Fall Break: Nov 25-28, 2026
- Winter Break: Dec 18-Jan 2, 2027
- Spring Break: Mar 24-30, 2027

**Saturday practices in Airtable (real):** Oct 10, Nov 7, Dec 5, Jan 9, Feb 6, Mar 6, Apr 10, Apr 24 ✅ confirmed accurate by Leanna

**Lucy events in Airtable (May 2026):**
- May 9: Lucy Private · Coach Dom · 12–1pm
- May 12: L2 Prep Clinic 5–6pm, Open Gym 6–7pm
- May 13: Open Gym 5–6:30pm, L3 Prep Clinic 6:30–7:30pm
- May 14: Open Gym 5–6:30pm, L2 Prep Clinic 6:30–7:30pm
- May 16: Lucy Private · Coach Dom · 1–2pm
- May 18: Lucy Tryout: Tumbling · 5–6pm
- May 20: Lucy Tryout: Stunting · 6–7:30pm
- May 21: Lucy Tryout: Stunting · 6–7:30pm

## Airtable field IDs (needed for MCP updates)

**Schedule Events** (`tbl0CgfVzcVa2i87k`):
- `fldAxftZJ8UNH3Dsq` = date · `fldWNseX4Y8Djxx2M` = kind (singleSelect) · `fldqHyklkxoGbfpop` = title · `fldsboZ4O2b4s3Yqd` = meta · `fld5UkYyc6iJvyj7B` = time · `fldIMYB7gxip5D748` = compId
- **kind options:** opengym, practice, lucy, other, cancelled (use `typecast: true` when creating)

**Competitions** (`tblwO8Lc3uJrLuDiy`):
- `fld36HPgYPUxifrRT` = id · `fld2lhe2YQZRLguBF` = name · `fldG43De56YRlmmGm` = short · `fldJkEk2MldQAJnbp` = venue · `fld5Z4Wv9LyKq4XHV` = city · `fldMnRv5heHlvem7B` = date · `fldoXY83PAmji4xbg` = endDate · `fld72a0pgKVATQsbX` = status (singleSelect: upcoming/past) · `fldBQRFVZpNlBpITC` = placement · `fldDyY8QExl4DoNcV` = of · `fldKgAf22itzSzVbI` = score · `fldz80nNXa0HK0JKx` = hasScoresheet · `fldIyWR61nZ8kcQCc` = crown (checkbox) · `fld1rNgp1qtU75Rik` = isShowcase (checkbox) · `fld9rL6eGa6BKpyTz` = noTravel (checkbox) · `fldGRsSBk3MgAR5Xv` = varsityUrl · `fldWJSa2QkuMoDFFt` = mat · `fldUvsuBOew2Ijnma` = performance · `fldfc0TUHZxhOuyJb` = day2Performance · `fldaftkRQQoDiiTUp` = awards · `fld2pW7FIv2TdfIoo` = travel (JSON) · `fldTksyCY0PCFFgZo` = lucyItinerary (JSON) · `fld2eyXlsu7mCy3l2` = day1Schedule (JSON) · `fld0oiVCaP2Ou5m3e` = day2Schedule (JSON) · `fldWDcHbEpTwsd50g` = docs (JSON) · `fldRTOykgxXuvwIlu` = divisionTeams (JSON)
- **Athena-specific** (use field name, not ID — IDs unconfirmed until first data entry): `scoreAthena` · `placementAthena` · `ofAthena` · `performanceAthena` · `day2PerformanceAthena` · `awardsAthena` · `divisionAthena` (JSON)
- **Confirmed Athena IDs**: `fldfURqzb3bxwLB6k` = scoreAthena · `fld6YJAOZbPwl1g0M` = placementAthena · `fldfdLKunEHFabwFW` = ofAthena · `fldyzpqvtjLhRtyRE` = divisionAthena

**Scoresheets** (`tblFAowYjjrgiJ7VV`):
- `fldHkOYxjKMy84WPS` = compId · `fldVinUkISo4kJq2e` = team (singleSelect: "electra" or "athena") · `fldlGoMBLywNdNQSQ` = pendingDay2 · `fldl7cUmYPMbY4bIq` = raw1 · `fld30urXHDNaXaWwi` = ded1 · `fldcbWn4gfyUSMVAX` = final1 · `flddjh9jsyArdY7qb` = place1 · `fldrmyfojQGBigggA` = of1 · `fld462POihFXKT63p` = raw2 · `fldu7lIrODneogElZ` = ded2 · `fldLFuVNQJOyuRMxt` = final2 · `fldIu4ExqHbEby4UZ` = place2 · `fldHLehwpbsctwgj2` = of2 · `fldn3YyGAqL8rZbwF` = categories1 · `fldD6eiOLP66j1x0V` = categories2 · `fldzvU65uXX32itg1` = deductionCards · `fldS3KEDTZDCm5VKP` = leaderboard · `fldiIlMMVNHt0j6BN` = sectionNotesBuilding · `fldt9rwlHGOKVaSgL` = sectionNotesTumbling

**Documents** (`tbl6yVDDuOw4HwYoC`):
- `fld3AhyfNjjCuYn0l` = name · `fld8PXdjY8KWiOd2s` = url · `fldycH7PR4bUz7xye` = category (singleSelect) · `flds35HeL0cRk08ne` = updatedDate · `fldiuNqN1zg0IBiZO` = size · `fld9tCF6YtzGjH9Cj` = pinned (checkbox)

## Session rules

- **Always give the push command** after any code change to a .jsx, .css, or other file in the project. Don't wait to be asked.
- **When flights are added for a comp, do ALL of the following:**
  1. **Check GCal first** — search for existing flight events on that date before creating new ones. Update if one exists; create if not.
  2. **Departure travel event** — auto-generated by `_buildSchedule` from `lucyItinerary.flights.outbound`. No Airtable schedule update needed. Add `airline` field to lucyItinerary.flights.outbound JSON (e.g. `"airline": "United Airlines"`) so it shows as subtitle.
  3. **Return travel event** — add/update Airtable Schedule Events: `kind=travel`, `title="✈️ FROM → TO"` (e.g. "✈️ IAH → SFO"), `meta`=airline name, `time`=departure time, `compId`=comp id.
  4. **Drive time from arrival airport to venue** — look up and store in `travel` JSON as `{"drive": "~25 min from IAH"}`. The no-travel venue card shows this automatically. Use WebFetch or knowledge to estimate; note the airport used.
  - Encore: ✅ all three done (Dec 11 depart auto, Dec 13 "Travel → Home" IAH→SFO, ~25 min from IAH)
- **When a hotel is added**, always include `mapUrl` in the `lucyItinerary.hotel` JSON — the "Open in Maps" button only appears when this field is set.

## Showcase events

NCE Showcase (Nov 22) is flagged `isShowcase=true` in Airtable (`fld1rNgp1qtU75Rik`). When set:
- Shows on Comps tab with a gold "Showcase" badge
- Detail page has no Teams tab
- Hero says "SHOWCASE DAY" / "Showcase · Complete" instead of comp language
- Excluded from Results/Scores tab entirely

## UI notes (for future sessions)

- **Calendar:** Mon–Sun weeks. Legend centered, 12px. Gym closed days render as single italic line: blue "— gym closed —" + gray reason. Empty days show nothing. Sort order same day: comp → practice → lucy → opengym → other → travel.
- **Home screen:** "Next 7 Days" section (not "This Week"). Documents section reads from `DOCUMENTS` global (standalone table). Doc rows: title + External icon only, no PDF box.
- **opengym legend label** is "Gym" (not "Open Gym")
- **Gym closed detection:** `_isGymClosed(e)` helper in screens.jsx — matches `kind === 'gym'` (GCal events, 🤸🏼 prefix) OR `kind === 'opengym' && title includes 'gym closed'` (Airtable). GCal kind=travel events are filtered out in `_buildSchedule` (app generates travel from lucyItinerary). Travel title format: `✈️ FROM → TO`; Airtable return events auto-transformed in rendering via `_travelTitle`/`_travelMeta`.

**Comp Info tab (no travel data):** Shows in this order:
1. Placeholder "Comp details will be released closer to the event." — only if nothing else available
2. Lucy's Itinerary (flights + hotel) — `paddingTop: 0` (first section)
3. Venue — `paddingTop: hasItinerary ? 12 : 0`
4. Varsity link — no "Learn More" header if it's the only thing; `paddingTop: varsityOnly ? 0 : 12`
5. Bottom buffer: `height: 24`

**lucyItinerary JSON format** (stored in `fldTksyCY0PCFFgZo`):
```json
{
  "flights": {
    "outbound": { "date": "FRI DEC 11", "from": "SFO", "to": "IAH", "depart": "12:33 PM" },
    "ret":      { "date": "SUN DEC 13", "from": "IAH", "to": "SFO", "depart": "8:15 PM" }
  },
  "hotel": {
    "name": "Hotel Name",
    "checkIn": "Dec 11",
    "checkOut": "Dec 13",
    "distToVenue": "0.4 miles · 8 min walk",
    "mapUrl": "https://maps.apple.com/?q=...",
    "confirmation": "XXXXXXXX"
  }
}
```
Flight date format: `"DOW MON DD"` (e.g. "FRI DEC 11") — code splits on space: `[0]` = weekday label, `slice(1).join(' ')` = "DEC 11".

- **Preview server:** `electra-dashboard` in `/Users/llofte/Desktop/.claude/launch.json`, port 3457, serves the project directory. Bash is unreliable (Apple proxy issue) — use Read/Edit/Write instead.

## Hotel confirmation numbers

| Comp | Hotel | Confirmation |
|---|---|---|
| Encore - Nationals (Dec 12-13) | Aloft by Marriott Houston Downtown | **78424296** |

## Next session priorities

1. **Set up iPhone workflow** — Claude.ai project with update instructions for Leanna to submit score updates, schedule changes, etc.

## Scoresheet workflow reminder

When Leanna provides post-comp scores:
1. Varsity link → update Competitions table: placement, of, score, status→"past", hasScoresheet→true (if sheet available)
2. Private scoresheet PDF → update Scoresheets table: all category/deduction/leaderboard JSON fields
See memory_scoring_system.md for full parsing guide.
