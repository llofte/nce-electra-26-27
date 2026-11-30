/* screens.jsx — Home, Calendar, Comps list, Results list */

// ============================================================
// HERO COMPONENTS
// ============================================================

// Next-comp hero (always shown when a future comp exists)
function HeroComp({ comp, daysOut, onOpen }) {
  return (
    <div className="hero-next grunge" onClick={onOpen}>
      <div className="chevron-bg"/>
      <div className="hn-content">
        <div className="hn-eyebrow">
          {daysOut === 0 ? (comp.isShowcase ? 'SHOWCASE DAY' : 'COMPETITION DAY') : `${daysOut} ${daysOut === 1 ? 'day' : 'days'} out`}
        </div>
        <div className="hn-ttl">{comp.name}</div>
        <div className="hn-sub">{comp.city}</div>
      </div>
    </div>
  );
}

// Agenda-style hero (default when no comp is imminent)
function HeroAgenda() {
  const todays = SCHEDULE.filter(e => e.date === '2026-03-02');
  return (
    <div className="hero-agenda grunge">
      <div className="stripe-bg"/>
      <div className="label">Mon · Mar 2 · {ATHLETE.team}</div>
      <div className="ttl">Today: <b>Full-out</b><br/>Practice 5:30P</div>
      <div className="sub">{TEAM.location} · Lucy + 23 teammates</div>
    </div>
  );
}

// ============================================================
// HOME SCREEN
// ============================================================
function HomeScreen({ tweaks, onOpenComp, onTab }) {
  // Respect preSeason tweak (preview empty-state)
  const allComps = getCompetitions(tweaks);
  const today    = getEffectiveToday(tweaks);

  // Next upcoming comp (always shown if one exists)
  const next = (() => {
    const c = allComps
      .filter(c => c.status === 'upcoming')
      .map(c => ({ ...c, daysOut: Math.max(0, D.days(today, D.parse(c.date))) }))
      .sort((a, b) => a.daysOut - b.daysOut)[0];
    return c || null;
  })();

  const upcoming = allComps.filter(c => c.status === 'upcoming').slice(0, 3);

  // Past comps → most recent first
  const past = allComps
    .filter(c => c.status === 'past')
    .sort((a, b) => b.date.localeCompare(a.date));

  const hasPast = past.length > 0;

  // Last result block
  const last = past[0];
  const ord = (p) => p === 1 ? 'st' : p === 2 ? 'nd' : p === 3 ? 'rd' : 'th';
  const lastE = past.find(c => c.placement != null);
  const lastPlace = lastE
    ? { ordShort: `${lastE.placement}${ord(lastE.placement)}`, of: lastE.of }
    : null;

  const scoredPast = past.filter(c => c.score != null && !isNaN(c.score) && !c.isShowcase && !c.isTest);
  const seasonAvg = scoredPast.length > 0
    ? (scoredPast.reduce((s, c) => s + c.score, 0) / scoredPast.length).toFixed(2)
    : null;

  const scoredPastA = past.filter(c => c.scoreAthena != null && !isNaN(c.scoreAthena) && !c.isShowcase && !c.isTest);
  const seasonAvgA = scoredPastA.length > 0
    ? (scoredPastA.reduce((s, c) => s + c.scoreAthena, 0) / scoredPastA.length).toFixed(2)
    : null;
  const lastA = past.find(c => c.placementAthena != null);

  // Total performances: exclude showcase/test events, 2-day comps = 2 performances
  const totalPerfs = past.filter(c => !c.isShowcase && !c.isTest).reduce((n, c) => n + (c.endDate && c.endDate !== c.date ? 2 : 1), 0);

  // next 7 days — grouped by date (normalize to midnight so today's events are included)
  const weekByDate = (() => {
    const map = {};
    const todayMid = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    SCHEDULE.filter(e => {
      const d = D.parse(e.date);
      return d >= todayMid && d < D.addDays(todayMid, 7);
    }).forEach(e => { (map[e.date] = map[e.date] || []).push(e); });
    return Object.keys(map).sort().map(date => ({ date, events: map[date] }));
  })();

  const todayDow = (() => {
    const d = new Date();
    return d.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
  })();
  const todayDate = (() => {
    const d = new Date();
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase();
  })();

  return (
    <div className="scr">
      <div style={{ position: 'relative' }}>
        <BrandMark/>
        <div style={{ position: 'absolute', top: 10, right: 'var(--pad-x)', textAlign: 'right' }}>
          <div style={{ font: '800 13px/1 "Barlow Condensed"', letterSpacing: '.18em', color: 'var(--text-faint)', textTransform: 'uppercase' }}>{todayDow}</div>
          <div style={{ font: '800 21px/1 "Barlow Condensed"', letterSpacing: '.06em', color: 'var(--text-dim)', textTransform: 'uppercase', marginTop: 4 }}>{todayDate}</div>
        </div>
      </div>

      {next && <HeroComp comp={next} daysOut={next.daysOut} onOpen={() => onOpenComp(next.id)}/>}

      {/* Stats — hidden until the first comp has results */}
      {hasPast && (
        <div style={{ display: 'flex', gap: 8, margin: '0 var(--pad-x) 2px' }}>
          {/* Electra card */}
          <div style={{ flex: 1, background: 'var(--bg-card)', border: '1px solid var(--line)', borderRadius: 'var(--radius)', padding: '10px 12px' }}>
            <div style={{ font: '800 11px/1 "Barlow Condensed"', letterSpacing: '.2em', textTransform: 'uppercase', color: 'var(--volt)', marginBottom: 8 }}>⚡️ Electra</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0 }}>
              <div className="stat" style={{ background: 'none', border: 'none', borderRight: '1px solid var(--line)', padding: '0 8px 0 0', borderRadius: 0 }}>
                <div className="l" style={{ font: '800 min(11px,3.5vw)/1 "Barlow Condensed"', letterSpacing: '.18em', color: 'var(--text-faint)', textTransform: 'uppercase' }}>Recent</div>
                <div className="v" style={{ font: '400 24px/1 Anton', color: 'var(--volt)', marginTop: 6 }}>{lastPlace ? <><b>{lastPlace.ordShort}</b><span style={{ fontSize: 14, color: 'var(--text-dim)' }}> /{lastPlace.of}</span></> : '—'}</div>
              </div>
              <div className="stat" style={{ background: 'none', border: 'none', padding: '0 0 0 8px', borderRadius: 0 }}>
                <div className="l" style={{ font: '800 min(11px,3.5vw)/1 "Barlow Condensed"', letterSpacing: '.18em', color: 'var(--text-faint)', textTransform: 'uppercase' }}>Average</div>
                <div className="v" style={{ font: '400 24px/1 Anton', color: 'var(--volt)', marginTop: 6 }}>{seasonAvg ?? '—'}</div>
              </div>
            </div>
          </div>
          {/* Athena card */}
          <div style={{ flex: 1, background: 'var(--bg-card)', border: '1px solid var(--line)', borderRadius: 'var(--radius)', padding: '10px 12px' }}>
            <div style={{ font: '800 11px/1 "Barlow Condensed"', letterSpacing: '.2em', textTransform: 'uppercase', color: 'var(--athena)', marginBottom: 8 }}>🦉 Athena</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0 }}>
              <div className="stat" style={{ background: 'none', border: 'none', borderRight: '1px solid var(--line)', padding: '0 8px 0 0', borderRadius: 0 }}>
                <div className="l" style={{ font: '800 min(11px,3.5vw)/1 "Barlow Condensed"', letterSpacing: '.18em', color: 'var(--text-faint)', textTransform: 'uppercase' }}>Recent</div>
                <div className="v" style={{ font: '400 24px/1 Anton', color: 'var(--athena)', marginTop: 6 }}>{lastA?.placementAthena ? <><b>{lastA.placementAthena}{ord(lastA.placementAthena)}</b><span style={{ fontSize: 14, color: 'var(--text-dim)' }}> /{lastA.ofAthena || 8}</span></> : '—'}</div>
              </div>
              <div className="stat" style={{ background: 'none', border: 'none', padding: '0 0 0 8px', borderRadius: 0 }}>
                <div className="l" style={{ font: '800 min(11px,3.5vw)/1 "Barlow Condensed"', letterSpacing: '.18em', color: 'var(--text-faint)', textTransform: 'uppercase' }}>Average</div>
                <div className="v" style={{ font: '400 24px/1 Anton', color: 'var(--athena)', marginTop: 6 }}>{seasonAvgA ?? '—'}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* This week glance */}
      <div className="section">
        <h2>
          <span className="title">Next 7 Days</span>
          <span className="more" onClick={() => onTab('calendar')} style={{ cursor: 'pointer' }}>Full Calendar →</span>
        </h2>
        <div>
          {weekByDate.map(({ date, events }) => {
            const d = D.parse(date);
            return (
              <div key={date} className="day-row">
                <div className={`date ${D.same(d, TODAY) ? 'today' : ''}`}>
                  <div className="dow">{D.dow(d)}</div>
                  <div className="dom">{D.dom(d)}</div>
                </div>
                <div className="events">
                  {events.map((e, i) => (
                    <div key={i} className={`ev ${e.kind}${e.team === 'athena' ? ' athena' : ''}`}>
                      <div className="what">
                        <div className="ttl">{e.title}</div>
                        {e.meta && <div className="meta">{e.meta}</div>}
                      </div>
                      <div className="time">{e.time}</div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Upcoming comps */}
      <div className="section">
        <h2>
          <span className="title">Upcoming Comps</span>
          <span className="more" onClick={() => onTab('comps')} style={{ cursor: 'pointer' }}>All →</span>
        </h2>
        {upcoming.map(c => <CompCard key={c.id} comp={c} onOpen={() => onOpenComp(c.id)}/>)}
      </div>

      {/* Documents — from standalone Documents table */}
      {typeof DOCUMENTS !== 'undefined' && DOCUMENTS.length > 0 && (
        <div className="section">
          <h2><span className="title">Documents</span></h2>
          {DOCUMENTS.map((d, i) => (
            <a key={i} className="doc-row" href={d.url} target="_blank" rel="noopener" style={{ textDecoration: 'none' }}>
              <div className="info">
                <div className="nm">{d.name}</div>
              </div>
              <div style={{ color: 'var(--gold-soft)', flexShrink: 0 }}><Icon.External s={18}/></div>
            </a>
          ))}
        </div>
      )}

      <div style={{ height: 24 }}/>
    </div>
  );
}

// ============================================================
// COMP CARD (list-style)
// ============================================================
function CompCard({ comp, onOpen }) {
  const d = D.parse(comp.date);
  const days = D.days(TODAY, d);
  const near = days >= 0 && days <= 7;
  return (
    <div className={`comp-card ${near ? 'near' : ''}`} onClick={onOpen}
         style={comp.isShowcase ? { outline: '1.5px dotted rgba(212,164,41,0.55)', outlineOffset: '-1px' } : undefined}>
      <div className="date-block">
        <div className="mo">{D.mon(d)}</div>
        <div className="day">{D.dom(d)}</div>
      </div>
      <div className="info">
        <div className="name">{comp.name}</div>
        <div className="loc">
          <Icon.Pin s={11}/> {comp.city}
          {days >= 0 && days <= 30 && <> · <span style={{ color: 'var(--gold)', fontWeight: 700 }}>{days === 0 ? 'TODAY' : `${days}d`}</span></>}
        </div>
      </div>
      <div className="chev">
        <Icon.Chev/>
      </div>
    </div>
  );
}

// ============================================================
// RESULT CARD — used on home (most recent past comp w/ scoresheet)
// ============================================================
function ResultCard() {
  const past = COMPETITIONS
    .filter(c => c.status === 'past' && c.hasScoresheet)
    .sort((a, b) => b.date.localeCompare(a.date));
  const c = past[0];
  if (!c) {
    return (
      <div className="card" style={{ padding: 16, color: 'var(--text-dim)', fontSize: 13, textAlign: 'center' }}>
        No results yet this season.
      </div>
    );
  }
  const d = D.parse(c.date);
  const place = c.placement;
  const suf = place === 1 ? 'st' : place === 2 ? 'nd' : place === 3 ? 'rd' : 'th';

  // pull leader info from scoresheet if available
  let behind = null;
  if (SCORESHEET.compId === c.id && place > 1) {
    const leader = SCORESHEET.leaderboard.find(t => t.rank === 1);
    if (leader) behind = { name: leader.name, score: leader.score, gap: (leader.score - c.score).toFixed(2) };
  }

  return (
    <div className="card tint-volt" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 16 }}>
      <div style={{ textAlign: 'center', flexShrink: 0 }}>
        <div style={{ font: '400 50px/1 Anton', color: 'var(--volt)' }}>{place}<sup style={{ fontSize: 20 }}>{suf}</sup></div>
        <div className="eyebrow" style={{ marginTop: 6 }}>of {c.of}</div>
      </div>
      <div style={{ flex: 1, borderLeft: '1px solid var(--line)', paddingLeft: 16 }}>
        <div className="eyebrow" style={{ color: 'var(--gold-soft)' }}>{c.name} · {D.mon(d)} {D.dom(d)}</div>
        <div style={{ font: '700 16px/1.2 "Barlow Condensed"', textTransform: 'uppercase', letterSpacing: '.04em', color: 'var(--text)', marginTop: 6 }}>
          Final score <span className="mono" style={{ color: 'var(--volt)' }}>{c.score.toFixed(2)}</span>
        </div>
        {behind && (
          <div style={{ fontSize: 13, color: 'var(--text-dim)', marginTop: 4 }}>
            {behind.gap} behind 1st · {behind.name}, {behind.score.toFixed(2)}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================
// CALENDAR SCREEN — month pager + week agenda
// ============================================================
function CalendarScreen({ onOpenComp, savedMonthIdx, onMonthChange }) {
  // Active month index into SEASON_MONTHS (May 2026 = 0 .. May 2027 = 12)
  const todayIdx = React.useMemo(() => {
    for (let i = 0; i < SEASON_MONTHS.length; i++) {
      const m = SEASON_MONTHS[i];
      if (m.getFullYear() === TODAY.getFullYear() && m.getMonth() === TODAY.getMonth()) return i;
    }
    return 0;
  }, []);

  const [activeIdx, _setActiveIdx] = React.useState(savedMonthIdx != null ? savedMonthIdx : todayIdx);
  const setActiveIdx = React.useCallback((idx) => {
    _setActiveIdx(idx);
    onMonthChange(idx);
  }, [onMonthChange]);
  // Build date → events map
  const byDate = React.useMemo(() => {
    const map = {};
    SCHEDULE.forEach(e => (map[e.date] ||= []).push(e));
    return map;
  }, []);

  const activeMonth = SEASON_MONTHS[activeIdx];
  const canPrev = activeIdx > 0;
  const canNext = activeIdx < SEASON_MONTHS.length - 1;
  const onCurrentMonth = activeIdx === todayIdx;

  // Handler for tapping a comp/travel event — accepts direct compId or falls back to date lookup
  const tapComp = (iso, compId) => {
    const cid = compId || COMP_BY_DATE[iso];
    if (cid) onOpenComp(cid);
  };

  return (
    <div className="scr">
      <ScreenHeader title="Season Calendar" sub="May 2026 – May 2027"/>

      {/* Month switcher */}
      <div className="cal-monthbar">
        <button
          className="mb-arr"
          onClick={() => canPrev && setActiveIdx(activeIdx - 1)}
          aria-label="Previous month"
          disabled={!canPrev}
        >
          <Icon.Chev dir="left"/>
        </button>
        <div className="mb-name">
          {activeMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        </div>
        <button
          className={`mb-today ${onCurrentMonth ? 'is-current' : ''}`}
          onClick={() => setActiveIdx(todayIdx)}
          disabled={onCurrentMonth}
          aria-label="Jump to today"
        >
          Today
        </button>
        <button
          className="mb-arr"
          onClick={() => canNext && setActiveIdx(activeIdx + 1)}
          aria-label="Next month"
          disabled={!canNext}
        >
          <Icon.Chev/>
        </button>
      </div>

      {/* Month grid */}
      <div className="cal-track">
        <div className="cal-page">
          <MonthGrid month={activeMonth} byDate={byDate}/>
        </div>
      </div>

      {/* Legend */}
      <div className="cal-legend">
        <span><i className="dot comp"/> Comp</span>
        <span><i className="dot practice"/> Practice</span>
        <span><i className="dot travel"/> Travel</span>
        <span><i className="dot opengym"/> Gym</span>
        <span><i className="dot lucy"/> Lucy</span>
        <span><i className="dot other"/> Other</span>
      </div>

      {/* Week-by-week agenda for the active month (key forces remount per month) */}
      <MonthAgenda
        key={activeIdx}
        month={activeMonth}
        byDate={byDate}
        isCurrentMonth={onCurrentMonth}
        onTapComp={tapComp}
      />
      <div style={{ height: 24 }}/>
    </div>
  );
}

// ─── Month grid (7×6 cells with dots) ───────────────────
function MonthGrid({ month, byDate }) {
  const firstOfMonth = new Date(month.getFullYear(), month.getMonth(), 1);
  const gridStart = new Date(firstOfMonth);
  gridStart.setDate(1 - ((firstOfMonth.getDay() + 6) % 7)); // Monday on or before

  // Build 6 weeks (42 days) of cells
  const cells = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + i);
    cells.push(d);
  }

  const _iso = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  // dot order so comp/lucy dots show before practice (most-important first)
  const DOT_PRIORITY = { comp: 0, lucy: 1, travel: 2, event: 3, opengym: 4, practice: 5 };

  return (
    <div className="month-grid">
      {['M','T','W','T','F','S','S'].map((d, i) => (
        <div key={'h'+i} className="mg-dow">{d}</div>
      ))}
      {cells.map((d, i) => {
        const inMonth = d.getMonth() === month.getMonth();
        const isToday = D.same(d, TODAY);
        const events = byDate[_iso(d)] || [];
        // dedupe by kind; for practice, use team-specific class
        const kinds = (() => {
          const pEvts = events.filter(e => e.kind === 'practice');
          const others = [...new Set(events.filter(e => e.kind !== 'practice').map(e => e.kind))];
          if (pEvts.length) {
            const hasE = pEvts.some(e => !e.team || e.team !== 'athena');
            const hasA = pEvts.some(e => e.team === 'athena');
            const cls = (hasE && hasA) ? 'practice'
              : hasA ? 'practice practice--athena'
              : 'practice practice--electra';
            others.push(cls);
          }
          return others.sort((a, b) => (DOT_PRIORITY[a.split(' ')[0]] ?? 99) - (DOT_PRIORITY[b.split(' ')[0]] ?? 99));
        })();
        return (
          <div key={i} className={`mg-cell${inMonth ? '' : ' out'}${isToday ? ' today' : ''}`}>
            <div className="mg-dn">{d.getDate()}</div>
            <div className="mg-dots">
              {kinds.slice(0, 4).map((k, di) => <span key={di} className={`dot ${k}`}/>)}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Month agenda (week-by-week list with accordion) ──
function MonthAgenda({ month, byDate, isCurrentMonth, onTapComp }) {
  const firstOfMonth = new Date(month.getFullYear(), month.getMonth(), 1);
  const lastOfMonth  = new Date(month.getFullYear(), month.getMonth() + 1, 0);

  // Walk week starts (Sun) overlapping this month
  const weeks = [];
  let cur = new Date(firstOfMonth);
  cur.setDate(1 - ((firstOfMonth.getDay() + 6) % 7)); // first Monday on/before first of month
  while (cur <= lastOfMonth) {
    weeks.push(new Date(cur));
    cur = new Date(cur.getTime() + 7 * 86400000);
  }

  const _iso = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  // Default open state:
  //  - in current month: only the week containing TODAY is expanded
  //  - in other months: all weeks expanded
  const initOpen = React.useMemo(() => {
    const o = {};
    weeks.forEach((ws, wi) => {
      const we = new Date(ws);
      we.setDate(ws.getDate() + 7); // Monday midnight = exclusive end of Sunday
      if (isCurrentMonth) {
        o[wi] = TODAY >= ws && TODAY < we;
      } else {
        o[wi] = true;
      }
    });
    return o;
  }, [month, isCurrentMonth]);

  const [open, setOpen] = React.useState(initOpen);
  const toggle = (wi) => setOpen(s => ({ ...s, [wi]: !s[wi] }));

  return (
    <>
      {weeks.map((ws, wi) => {
        const days = Array.from({ length: 7 }, (_, i) => {
          const d = new Date(ws);
          d.setDate(ws.getDate() + i);
          return d;
        });
        const we = days[6];

        // count events in this week
        const weekEvents = days.reduce((n, d) => n + (byDate[_iso(d)]?.length || 0), 0);
        const isOpen = !!open[wi];

        return (
          <div key={wi} className="section week-section">
            <h2 className="week-hdr" onClick={() => toggle(wi)}>
              <span className="title">
                Week of {D.mon(ws)} {D.dom(ws)}
              </span>
              <span className="week-meta">
                {!isOpen && weekEvents > 0 && (
                  <span className="week-count">{weekEvents} {weekEvents === 1 ? 'event' : 'events'}</span>
                )}
                <Icon.Chev dir={isOpen ? 'up' : 'down'}/>
              </span>
            </h2>
            <div style={{ overflow: 'hidden', maxHeight: isOpen ? 2000 : 0, transition: 'max-height 0.22s ease' }}>
              {days.map((d, di) => {
                const events = byDate[_iso(d)] || [];
                const isInMonth = d.getMonth() === month.getMonth();
                const isToday = D.same(d, TODAY);
                return (
                  <div key={di} className={`day-row ${events.length === 0 ? 'empty' : ''} ${!isInMonth ? 'out-of-month' : ''}`}>
                    <div className={`date ${isToday ? 'today' : ''}`}>
                      <div className="dow">{D.dow(d)}</div>
                      <div className="dom">{D.dom(d)}</div>
                    </div>
                    <div className="events">
                      {events.length === 0
                        ? null
                        : events.map((e, i) => {
                            if (e.kind === 'opengym' && e.title === 'Gym Closed') {
                              return (
                                <div key={i} style={{ display: 'flex', alignItems: 'center', padding: '4px 0', minHeight: 48 }}>
                                  <span style={{ fontStyle: 'italic', fontSize: 14 }}>
                                    <span style={{ color: 'var(--gold-soft)' }}>— gym closed —</span>
                                    {e.meta && <span style={{ color: 'var(--text-faint)' }}> {e.meta.toLowerCase()}</span>}
                                  </span>
                                </div>
                              );
                            }
                            const isLinked = e.kind === 'comp' || !!e.compId;
                            return (
                              <div key={i} className={`ev ${e.kind}${e.team === 'athena' ? ' athena' : ''}`}
                                   onClick={isLinked ? () => onTapComp(_iso(d), e.compId) : undefined}
                                   style={{ cursor: isLinked ? 'pointer' : 'default' }}>
                                <div className="what">
                                  <div className="ttl">{e.title}</div>
                                  {e.meta && <div className="meta">{e.meta}</div>}
                                </div>
                                {e.time && <div className="time">{e.time}</div>}
                              </div>
                            );
                          })
                      }
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </>
  );
}

// ============================================================
// COMPS LIST SCREEN
// ============================================================
function CompsScreen({ tweaks, onOpenComp }) {
  const allComps = getCompetitions(tweaks);
  const upcoming = allComps.filter(c => c.status === 'upcoming');
  const past     = allComps.filter(c => c.status === 'past');
  return (
    <div className="scr">
      <ScreenHeader title="Season Events" sub={`Electra · Athena · ${TEAM.season}`}/>

      <div className="section">
        <h2>
          <span className="title">Upcoming · {upcoming.length}</span>
          <span className="more" style={{ color: 'var(--text-faint)' }}>Sorted by date</span>
        </h2>
        {upcoming.map(c => <CompCard key={c.id} comp={c} onOpen={() => onOpenComp(c.id)}/>)}
      </div>

      {past.length > 0 && (
        <div className="section">
          <h2>
            <span className="title">Past · {past.length}</span>
            <span className="more" style={{ color: 'var(--text-faint)' }}>This season</span>
          </h2>
          {past.map(c => {
            const ord = (p) => p === 1 ? '1st' : p === 2 ? '2nd' : p === 3 ? '3rd' : `${p}th`;
            const extraStyle = c.isShowcase
              ? { outline: '1.5px dotted rgba(212,164,41,0.4)', outlineOffset: '-1px' }
              : c.isTest
                ? { outline: '1.5px dotted rgba(255,255,255,0.15)', outlineOffset: '-1px' }
                : {};
            return (
              <div key={c.id} className="comp-card" onClick={() => onOpenComp(c.id)} style={extraStyle}>
                <div className="date-block">
                  <div className="mo">{D.mon(D.parse(c.date))}</div>
                  <div className="day">{D.dom(D.parse(c.date))}</div>
                </div>
                <div className="info">
                  <div className="name">{c.name}</div>
                  <div className="loc">
                    <Icon.Pin s={11}/> {c.city}
                    {c.isShowcase
                      ? <> · <span style={{ color: 'var(--text-faint)', fontStyle: 'italic' }}>showcase</span></>
                      : c.isTest
                        ? <> · <span style={{ color: 'var(--text-faint)', fontStyle: 'italic' }}>test event</span></>
                        : (c.score != null || c.scoreAthena != null)
                          ? <>
                              {c.score != null && <> · <span className="mono" style={{ color: 'var(--volt)' }}>⚡️{c.score}</span> <span style={{ color: 'var(--gold-soft)', fontWeight: 700 }}>{ord(c.placement)}{c.of ? `/${c.of}` : ''}</span></>}
                              {c.scoreAthena != null && <> · <span className="mono" style={{ color: 'var(--athena)' }}>🦉{c.scoreAthena}</span> <span style={{ color: 'var(--gold-soft)', fontWeight: 700 }}>{ord(c.placementAthena)}{c.ofAthena ? `/${c.ofAthena}` : ''}</span></>}
                            </>
                          : null
                    }
                  </div>
                </div>
                <div className="chev"><Icon.Chev/></div>
              </div>
            );
          })}
        </div>
      )}
      <div style={{ height: 24 }}/>
    </div>
  );
}

Object.assign(window, {
  HomeScreen, HeroComp, HeroAgenda, CompCard, ResultCard,
  CalendarScreen, CompsScreen,
});
