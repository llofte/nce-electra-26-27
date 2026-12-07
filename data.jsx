/* data.jsx — Airtable (competitions, scoresheets, docs) + Google Calendar (schedule events)
   Fetches live data at load time. Exposes window.DATA_READY (a Promise).
   All other files read from window globals set when that promise resolves.
*/

const _AT_BASE  = 'appEgCbsF6WqbE00L';
const _AT_TOKEN = 'pat4CAmwCXz8nym0u.68a3330cec9f83ee61c393eed50daf4eaa210de6e9fc5c2e548a1410ade8f0fc';
const _TABLES = {
  competitions:   'tblwO8Lc3uJrLuDiy',
  scoresheets:    'tblFAowYjjrgiJ7VV',
  documents:      'tbl6yVDDuOw4HwYoC',
};

const _GC_CALENDAR_ID = '900f97984ef6ce54d8b76f179f549736d7b863bdf3cae5588023844ca60f0e7f@group.calendar.google.com';
const _GC_API_KEY     = 'AIzaSyDAkQ4CTadNE8ff3jjkducWMhOGeoX73pI';

// Fetch every record from an Airtable table, handling pagination automatically
async function _fetchAll(tableId) {
  const records = [];
  let offset = null;
  do {
    const url = `https://api.airtable.com/v0/${_AT_BASE}/${tableId}` +
      (offset ? `?offset=${encodeURIComponent(offset)}` : '');
    const res = await fetch(url, { headers: { Authorization: `Bearer ${_AT_TOKEN}` } });
    if (!res.ok) throw new Error(`Airtable ${tableId}: ${res.status}`);
    const data = await res.json();
    records.push(...data.records.map(r => r.fields));
    offset = data.offset || null;
  } while (offset);
  return records;
}

function _json(str) {
  if (!str) return null;
  try { return JSON.parse(str); } catch(e) { return null; }
}

// ============================================================
// GOOGLE CALENDAR — schedule events
// ============================================================

function _fmtTimeRange(startDT, endDT, tz) {
  const toH = (dt) => {
    const d = new Date(dt);
    if (tz) {
      const parts = new Intl.DateTimeFormat('en-US', {
        hour: 'numeric', minute: '2-digit', hour12: true, timeZone: tz
      }).formatToParts(d);
      const h = parts.find(p => p.type === 'hour')?.value || '12';
      const m = parts.find(p => p.type === 'minute')?.value || '00';
      const suffix = (parts.find(p => p.type === 'dayPeriod')?.value || 'am').toLowerCase();
      return { str: m === '00' ? h : `${h}:${m}`, suffix };
    }
    let h = d.getHours(), m = d.getMinutes();
    const suffix = h >= 12 ? 'pm' : 'am';
    if (h > 12) h -= 12;
    if (h === 0) h = 12;
    return { str: m ? `${h}:${String(m).padStart(2,'0')}` : String(h), suffix };
  };
  const s = toH(startDT), e = toH(endDT);
  if (s.suffix === e.suffix) return `${s.str} – ${e.str} ${e.suffix}`;
  return `${s.str} ${s.suffix} – ${e.str} ${e.suffix}`;
}

function _parseGCalEvent(ev) {
  const summary  = ev.summary || '';
  const desc     = ev.description || '';
  const startRaw = ev.start?.dateTime || ev.start?.date || '';
  const date     = startRaw.substring(0, 10);
  const time     = ev.start?.dateTime && ev.end?.dateTime
    ? _fmtTimeRange(ev.start.dateTime, ev.end.dateTime, ev.start?.timeZone)
    : '';

  // Explicit kind/type tag in description takes priority over title inference
  const kindMatch = desc.match(/(?:^|\n)(?:kind|type):(\w+)/);
  let kind;
  if (kindMatch) {
    kind = kindMatch[1];
  } else {
    const lower = summary.toLowerCase();
    if (summary.startsWith('🤸🏼'))            kind = 'gym';
    else if (lower.includes('practice'))     kind = 'practice';
    else if (lower.includes('flyer class'))  kind = 'practice';
    else if (lower.includes('gym closed'))   kind = 'gym';
    else if (lower.includes('open gym'))     kind = 'opengym';
    else if (lower.includes('lucy') || summary.includes('👱'))  kind = 'lucy';
    else if (lower.includes('drive') || summary.includes('🚗') || summary.includes('✈') || summary.includes('🛫') || summary.includes('🛬'))  kind = 'travel';
    else if (lower.includes('cancel'))       kind = 'cancelled';
    else kind = 'other';
  }

  // Strip kind:/type: tag from meta
  const meta = desc.replace(/(?:^|\n)(?:kind|type):\w+/g, '').trim();

  const gymLocation = 'Nor Cal Elite\n1919 Monterey Rd, unit-50, San Jose, CA 95112, United States';
  const result = { date, kind, title: summary.replace(/\s*\(added\)/gi, '').trim(), time, meta, location: ev.location || (kind === 'practice' ? gymLocation : '') };
  if (summary.startsWith('🦉') || summary.startsWith('⚔️')) result.team = 'athena';
  // Store end date for multi-day all-day events (for Athena practice suppression)
  if (ev.start?.date && ev.end?.date) {
    const endD = new Date(ev.end.date + 'T00:00:00');
    const startD = new Date(date + 'T00:00:00');
    if (endD - startD > 86400000) result.endDate = ev.end.date;
  }
  return result;
}

async function _fetchGCalEvents() {
  const events = [];
  let pageToken = null;
  do {
    const params = new URLSearchParams({
      key:          _GC_API_KEY,
      timeMin:      '2026-05-01T00:00:00Z',
      timeMax:      '2027-06-01T00:00:00Z',
      singleEvents: 'true',
      orderBy:      'startTime',
      maxResults:   '2500',
    });
    if (pageToken) params.set('pageToken', pageToken);
    const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(_GC_CALENDAR_ID)}/events?${params}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Google Calendar: ${res.status}`);
    const data = await res.json();
    events.push(...(data.items || []));
    pageToken = data.nextPageToken || null;
  } while (pageToken);
  return events.map(_parseGCalEvent);
}

// ============================================================
// SCHEDULE — merge GCal events with competition auto-gen
// ============================================================
const _iso = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

function _buildSchedule(competitions, gcalEvents) {
  const cancelledDates = new Set();
  const events = [];

  gcalEvents.forEach(e => {
    if (e.kind === 'cancelled') cancelledDates.add(e.date);
    else events.push(e);
  });

  const _MONTHS = {JAN:0,FEB:1,MAR:2,APR:3,MAY:4,JUN:5,JUL:6,AUG:7,SEP:8,OCT:9,NOV:10,DEC:11};
  const _parseFlightDate = (str, year) => {
    const m = str && str.match(/([A-Z]{3})\s+(\d+)/);
    if (!m || _MONTHS[m[1]] === undefined) return null;
    return _iso(new Date(year, _MONTHS[m[1]], parseInt(m[2])));
  };

  // Build set of dates where app will auto-generate travel events (suppress matching GCal travel on those dates)
  const autoTravelDates = new Set();
  competitions.forEach(c => {
    if (!c.noTravel) {
      const d1 = new Date(c.date + 'T00:00:00');
      autoTravelDates.add(_iso(new Date(d1.getTime() - 86400000)));
    }
    const ret = c.lucyItinerary?.flights?.ret;
    if (ret) {
      const retDate = _parseFlightDate(ret.date, parseInt(c.date.substring(0, 4)));
      if (retDate) autoTravelDates.add(retDate);
    }
  });

  // Drop hidden events, GCal travel on auto-generated dates, cancelled practices,
  // and GCal performance/awards events (replaced by Airtable-derived perf events below)
  const filtered = events.filter(e => e.kind !== 'hidden' && !(e.kind === 'travel' && autoTravelDates.has(e.date)) && !(e.kind === 'practice' && cancelledDates.has(e.date)) && !(e.title && (e.title.includes('Performance @') || e.title.includes('Awards 🏆'))));

  // Auto-add comp days + travel from the competitions list
  competitions.forEach(c => {
    if (!c.noTravel) {
      const d1 = new Date(c.date + 'T00:00:00');
      const travel = new Date(d1.getTime() - 86400000);
      const outbound = c.lucyItinerary?.flights?.outbound;
      filtered.push({
        date:  _iso(travel), kind: 'travel', compId: c.id,
        title: outbound ? `✈️ ${outbound.from} → ${outbound.to}` : `Travel → ${c.city.split(',')[0]}`,
        meta:  outbound?.airline || '',
        time:  outbound ? outbound.depart : '',
      });
    }
    // Return flight
    const ret = c.lucyItinerary?.flights?.ret;
    if (ret) {
      const retDate = _parseFlightDate(ret.date, parseInt(c.date.substring(0, 4)));
      if (retDate) {
        filtered.push({
          date: retDate, kind: 'travel', compId: c.id,
          title: `✈️ ${ret.from} → ${ret.to}`,
          meta: ret.airline || '',
          time: ret.depart || '',
        });
      }
    }
    filtered.push({ date: c.date,    kind: 'comp', compId: c.id, title: c.isShowcase ? c.name : `${c.name} · Day 1`, meta: c.day1Note || c.city, time: '' });
    if (c.endDate) {
      filtered.push({ date: c.endDate, kind: 'comp', compId: c.id, title: `${c.name} · Day 2`, meta: c.day2Note || c.city, time: '' });
    }

    // Add performance + awards entries with exact times
    const _perfDate = (iso) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });
    const _perfTime = (iso) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Los_Angeles' });
    [
      c.performance           && { iso: c.performance,           title: '⚡️ Performance' },
      c.day2Performance       && { iso: c.day2Performance,       title: '⚡️ Performance' },
      c.performanceAthena     && { iso: c.performanceAthena,     title: '⚔️ Performance' },
      c.day2PerformanceAthena && { iso: c.day2PerformanceAthena, title: '⚔️ Performance' },
      c.awards                && { iso: c.awards,                title: '⚡️ Awards 🏆' },
      c.awardsAthena          && { iso: c.awardsAthena,          title: '⚔️ Awards 🏆' },
    ].filter(Boolean).forEach(({ iso, title }) => {
      filtered.push({ date: _perfDate(iso), kind: 'perf', compId: c.id, title, meta: '', time: _perfTime(iso) });
    });
  });

  // Build comp day map for context-aware travel sort positioning
  const compDays = {};
  competitions.forEach(c => {
    compDays[c.date] = { ...compDays[c.date], isFirst: true };
    const lastDay = c.endDate || c.date;
    compDays[lastDay] = { ...compDays[lastDay], isLast: true };
  });

  // Assign each travel event a sort position:
  //   0   = before comp/practice (first in day)
  //   100 = after comp/practice (last in day)
  filtered.forEach(e => {
    if (e.kind !== 'travel') return;
    const info = compDays[e.date];
    if (info) {
      // Travel on a comp day: last comp day → after comp; first (only) comp day → before comp
      e._travelPos = info.isLast ? 100 : 0;
    } else {
      const d = new Date(e.date + 'T00:00:00');
      const next = _iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1));
      const prev = _iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1));
      if (compDays[next]?.isFirst) {
        e._travelPos = 100; // departure day before comp: travel last
      } else if (compDays[prev]?.isLast) {
        e._travelPos = 0;   // return day after comp: travel first
      } else {
        e._travelPos = 100; // default: travel last
      }
    }
  });

  const kindOrder = { comp: 1, perf: 1, practice: 2, lucy: 3, opengym: 4, other: 5 };
  const parseTime = (t) => {
    if (!t) return -1;
    const m = t.match(/^(\d+)(?::(\d+))?/);
    if (!m) return -1;
    let h = parseInt(m[1]), min = parseInt(m[2] || '0');
    const lower = t.toLowerCase();
    if (lower.includes('pm') && h !== 12) h += 12;
    if (!lower.includes('pm') && !lower.includes('am') && h < 7) h += 12;
    if (!lower.includes('pm') && h === 12) h = 0;
    return h * 60 + min;
  };
  return filtered.sort((a, b) => {
    const dateDiff = a.date.localeCompare(b.date);
    if (dateDiff !== 0) return dateDiff;
    // Only use time comparison when BOTH events have explicit times (time override for travel rules)
    const ta = parseTime(a.time), tb = parseTime(b.time);
    if (ta !== -1 && tb !== -1 && ta !== tb) return ta - tb;
    const aOrd = a.kind === 'travel' ? (a._travelPos ?? 100) : (kindOrder[a.kind] ?? 99);
    const bOrd = b.kind === 'travel' ? (b._travelPos ?? 100) : (kindOrder[b.kind] ?? 99);
    return aOrd - bOrd;
  });
}

// ============================================================
// Transform Airtable field objects → app-expected shapes
// ============================================================

function _transformCompetitions(fields) {
  return fields
    .map(f => {
      const comp = {
        id:           f.id,
        name:         f.name,
        short:        f.short,
        venue:        f.venue,
        city:         f.city,
        date:         f.date,
        endDate:      f.endDate || null,
        // Status comes purely from dates (Airtable's status field is ignored):
        // before start = upcoming, start..end = live, after end = past.
        // "Scores are final" on comp day is driven by the scoresheet data itself, not status.
        status: (() => {
          const t = _iso(new Date());
          if (!f.date) return 'upcoming';
          if (t < f.date) return 'upcoming';
          if (t > (f.endDate || f.date)) return 'past';
          return 'live';
        })(),
        hasScoresheet: f.hasScoresheet || false,
        isShowcase:    f.isShowcase    || false,
        isTest:        f.isTest        || false,
        noTravel:      f.noTravel      || false,
      };
      if (f.day1Note)               comp.day1Note              = f.day1Note;
      if (f.day2Note)               comp.day2Note              = f.day2Note;
      if (f.placement)             comp.placement             = f.placement;
      if (f.of)                    comp.of                    = f.of;
      if (f.score)                 comp.score                 = f.score;
      if (f.scoreAthena)           comp.scoreAthena           = f.scoreAthena;
      if (f.placementAthena)       comp.placementAthena       = f.placementAthena;
      if (f.ofAthena)              comp.ofAthena              = f.ofAthena;
      if (f.varsityUrl)            comp.varsityUrl            = f.varsityUrl;
      if (f.mat)                   comp.mat                   = f.mat;
      if (f.performance)           comp.performance           = f.performance;
      if (f.day2Performance)       comp.day2Performance       = f.day2Performance;
      if (f.performanceAthena)     comp.performanceAthena     = f.performanceAthena;
      if (f.day2PerformanceAthena) comp.day2PerformanceAthena = f.day2PerformanceAthena;
      if (f.awards)                comp.awards                = f.awards;
      if (f.awardsAthena)          comp.awardsAthena          = f.awardsAthena;
      if (f.awardsVenue)           comp.awardsVenue           = f.awardsVenue;

      const travel        = _json(f.travel);
      const lucyItinerary = _json(f.lucyItinerary);
      const day1Schedule  = _json(f.day1Schedule);
      const day2Schedule  = _json(f.day2Schedule);
      const docs          = _json(f.docs);
      const division      = _json(f.divisionTeams);

      if (travel)        comp.travel        = travel;
      if (lucyItinerary) comp.lucyItinerary = lucyItinerary;
      if (day1Schedule || day2Schedule) {
        comp.schedule = {};
        if (day1Schedule) comp.schedule.day1 = day1Schedule;
        if (day2Schedule) comp.schedule.day2 = day2Schedule;
      }
      if (docs) comp.docs = docs;
      const _normDiv = (d) => d ? (Array.isArray(d) ? { teams: d } : d) : null;
      const divE = _normDiv(division);
      const divA = _normDiv(_json(f.divisionAthena));
      if (divE) comp.division       = divE;
      if (divA) comp.divisionAthena = divA;

      const nceResults = _json(f.nceResults);
      if (nceResults) comp.nceResults = nceResults;

      return comp;
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

function _transformScoresheets(fields) {
  const map = {};
  fields.forEach(f => {
    const sheet = {
      compId:      f.compId,
      pendingDay2: f.pendingDay2 || false,
      totals1: {
        raw:        f.raw1   || 0,
        deductions: f.ded1   || 0,
        final:      f.final1 || 0,
        placement:  f.place1 || 0,
        of:         f.of1    || 0,
      },
      categories1:  _json(f.categories1)  || [],
      deductions1:  [],
      leaderboard:  _json(f.leaderboard)  || [],
    };

    if (f.raw2) {
      sheet.totals = {
        raw:        f.raw2   || 0,
        deductions: f.ded2   || 0,
        final:      f.final2 || 0,
        placement:  f.place2 || 0,
        of:         f.of2    || 0,
      };
      sheet.categories  = _json(f.categories2) || [];
      sheet.deductions  = [];
    }

    const deductionCards = _json(f.deductionCards);
    if (deductionCards) sheet.deductionCards = deductionCards;
    const deductionCards2 = _json(f.deductionCards2);
    if (deductionCards2) sheet.deductionCards2 = deductionCards2;

    if (f.sectionNotesBuilding || f.sectionNotesTumbling) {
      sheet.sectionNotes = {
        building: f.sectionNotesBuilding || '',
        tumbling: f.sectionNotesTumbling || '',
      };
    }

    const team = f.team || 'electra';
    if (!map[f.compId]) map[f.compId] = {};
    map[f.compId][team] = sheet;
  });
  return map;
}

// ============================================================
// Static globals (never change mid-season)
// ============================================================
const ATHLETE = {
  name:     'Lucy',
  team:     'Electra',
  division: 'L2 Senior Small',
};

const TEAM = {
  gym:      'NorCal Elite All-Stars',
  location: 'San Jose, CA',
  team:     'Electra',
  division: 'Level 2 Senior Small',
  coach:    'Coach Tay & Coach Reagan',
  season:   '2026–27',
};

const SEASON_MONTHS = (() => {
  const months = [];
  for (let i = 0; i < 13; i++) months.push(new Date(2026, 4 + i, 1));
  return months;
})();

// ============================================================
// Bootstrap — fetch everything, set window globals, resolve
// ============================================================
window.DATA_READY = (async () => {
  const [compFields, sheetFields, gcalEvents, docFields] = await Promise.all([
    _fetchAll(_TABLES.competitions),
    _fetchAll(_TABLES.scoresheets),
    _fetchGCalEvents(),
    _fetchAll(_TABLES.documents),
  ]);

  const COMPETITIONS = _transformCompetitions(compFields);
  const SCORESHEETS  = _transformScoresheets(sheetFields);
  const SCHEDULE     = _buildSchedule(COMPETITIONS, gcalEvents);

  const COMP_BY_DATE = {};
  COMPETITIONS.forEach(c => {
    COMP_BY_DATE[c.date] = c.id;
    if (c.endDate) COMP_BY_DATE[c.endDate] = c.id;
  });

  const SCORESHEET     = SCORESHEETS['volt-2026']?.electra || null;
  const SCORESHEET_BCB = SCORESHEETS['bcb-2026']?.electra  || null;

  const DOCUMENTS = [...docFields].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

  Object.assign(window, {
    TODAY: new Date(),
    ATHLETE, TEAM, SEASON_MONTHS,
    COMPETITIONS, SCORESHEETS, SCORESHEET, SCORESHEET_BCB,
    SCHEDULE, COMP_BY_DATE,
    DOCUMENTS,
  });
})();
