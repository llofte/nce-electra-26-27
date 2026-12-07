/* screens.jsx — Home, Calendar, Comps list, Results list */

// ─── Shared helpers ──────────────────────────────────────────
function _isGymClosed(e) {
  return (e.kind === 'gym' || e.kind === 'opengym') && e.title.toLowerCase().includes('gym closed');
}
function _gymReason(e) {
  let r = '';
  if (e.meta) r = e.meta;
  else if (e.kind === 'gym') r = e.title.replace(/^🤸🏼\s*/u, '').replace(/^gym closed[\s\-–]*/i, '').trim();
  return r.replace(/^[\-–—\s]+/, '').trim().toLowerCase();
}
// For old-format Airtable return travel (title="Travel → Home", meta="IAH → SFO"),
// display as "✈️ IAH → SFO". New-format outbound (title starts with ✈) passes through unchanged.
function _travelTitle(e) {
  if (e.kind !== 'travel') return e.title;
  if (!e.title.startsWith('✈') && e.meta?.includes('→')) return `✈️ ${e.meta}`;
  return e.title;
}
function _travelMeta(e) {
  if (e.kind !== 'travel') return e.meta;
  if (!e.title.startsWith('✈') && e.meta?.includes('→')) return null;
  return e.meta;
}

// ============================================================
// HERO COMPONENTS
// ============================================================

// Next-comp hero (always shown when a future comp exists)
function HeroComp({ comp, daysOut, dayNum, onOpen, onOpenScore }) {
  const hasScores = comp.score != null || comp.scoreAthena != null || comp.hasScoresheet;
  return (
    <div className="hero-next grunge" onClick={onOpen}>
      <div className="chevron-bg"/>
      <div className="hn-content">
        <div className="hn-eyebrow">
          {daysOut === 0
            ? (comp.isShowcase ? 'SHOWCASE DAY' : dayNum ? `COMPETITION DAY ${dayNum}` : 'COMPETITION DAY')
            : `${daysOut} ${daysOut === 1 ? 'day' : 'days'} out`}
        </div>
        <div className="hn-ttl">{comp.name}</div>
        <div className="hn-sub">{comp.city}</div>
        {daysOut === 0 && hasScores && onOpenScore && (
          <button
            onClick={e => { e.stopPropagation(); onOpenScore(comp.id, 'electra'); }}
            className="btn ghost block"
            style={{ marginTop: 12, position: 'relative', zIndex: 2 }}
          >
            <Icon.Trophy s={14}/> View Scores
          </button>
        )}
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
function HomeScreen({ tweaks, onOpenComp, onOpenScore, onTab }) {
  // Respect preSeason tweak (preview empty-state)
  const allComps = getCompetitions(tweaks);
  const today    = getEffectiveToday(tweaks);

  // Next upcoming comp (always shown if one exists)
  const next = (() => {
    const c = allComps
      .filter(c => c.status === 'upcoming' || c.status === 'live')
      .filter(c => D.days(today, D.parse(c.endDate || c.date)) >= 0) // skip comps that already ended (e.g. app left open overnight)
      .map(c => ({ ...c, daysOut: Math.max(0, D.days(today, D.parse(c.date))) }))
      .sort((a, b) => a.daysOut - b.daysOut)[0];
    return c || null;
  })();

  // Day 1 vs Day 2 for two-day comps happening today
  const nextDayNum = (() => {
    if (!next || next.daysOut !== 0 || !next.endDate || next.endDate === next.date) return null;
    const todayISO = today.getFullYear() + '-' + String(today.getMonth()+1).padStart(2,'0') + '-' + String(today.getDate()).padStart(2,'0');
    return todayISO === next.endDate ? 2 : 1;
  })();

  const upcoming = allComps.filter(c => c.status === 'upcoming').slice(0, 3);

  // Past comps (status=past only) — used for the past section list and perf count
  const past = allComps
    .filter(c => c.status === 'past')
    .sort((a, b) => b.date.localeCompare(a.date));

  // Stats source: past + live comps with scores (don't wait for status=past to show data)
  const pastOrLive = allComps
    .filter(c => c.status === 'past' || c.status === 'live')
    .sort((a, b) => b.date.localeCompare(a.date));

  // A comp counts in stats only when that team's final scores are confirmed in the scoresheet
  const _hasFinalsE = (c) => c.status === 'past' ||
    !!(typeof SCORESHEETS !== 'undefined' && SCORESHEETS[c.id]?.electra?.totals);
  const _hasFinalsA = (c) => c.status === 'past' ||
    !!(typeof SCORESHEETS !== 'undefined' && SCORESHEETS[c.id]?.athena?.totals);

  // Last result block
  const last = past[0];
  const ord = (p) => p === 1 ? 'st' : p === 2 ? 'nd' : p === 3 ? 'rd' : 'th';
  const lastE = pastOrLive.find(c => _hasFinalsE(c) && c.placement != null);
  const lastPlace = lastE
    ? { ordShort: `${lastE.placement}${ord(lastE.placement)}`, of: lastE.of }
    : null;

  const scoredPast = pastOrLive.filter(c => _hasFinalsE(c) && c.score != null && !isNaN(c.score) && !c.isShowcase && !c.isTest);
  const seasonAvg = scoredPast.length > 0
    ? (scoredPast.reduce((s, c) => s + c.score, 0) / scoredPast.length).toFixed(2)
    : null;

  const scoredPastA = pastOrLive.filter(c => _hasFinalsA(c) && c.scoreAthena != null && !isNaN(c.scoreAthena) && !c.isShowcase && !c.isTest);
  const seasonAvgA = scoredPastA.length > 0
    ? (scoredPastA.reduce((s, c) => s + c.scoreAthena, 0) / scoredPastA.length).toFixed(2)
    : null;
  const lastA = pastOrLive.find(c => _hasFinalsA(c) && c.placementAthena != null);

  // Show stats block as soon as any team has confirmed final scores
  const hasPast = scoredPast.length > 0 || scoredPastA.length > 0;

  // Total performances: only count fully completed comps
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
      <div style={{ position: 'sticky', top: 'var(--safe-top)', zIndex: 20, background: 'var(--bg)' }}>
        <div style={{ position: 'relative' }}>
          <BrandMark/>
          <div style={{ position: 'absolute', top: 10, right: 'var(--pad-x)', textAlign: 'right' }}>
            <div style={{ font: '800 13px/1 "Barlow Condensed"', letterSpacing: '.18em', color: 'var(--text-faint)', textTransform: 'uppercase' }}>{todayDow}</div>
            <div style={{ font: '800 21px/1 "Barlow Condensed"', letterSpacing: '.06em', color: 'var(--text-dim)', textTransform: 'uppercase', marginTop: 4 }}>{todayDate}</div>
          </div>
        </div>
      </div>

      {next && <HeroComp comp={next} daysOut={next.daysOut} dayNum={nextDayNum} onOpen={() => onOpenComp(next.id)} onOpenScore={onOpenScore}/>}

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
            <div style={{ font: '800 11px/1 "Barlow Condensed"', letterSpacing: '.2em', textTransform: 'uppercase', color: 'var(--athena)', marginBottom: 8 }}>⚔️ Athena</div>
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
        <div style={{ padding: '0 0 4px' }}>
          {weekByDate.map(({ date, events: rawEvents }, ri) => {
            const d = D.parse(date);
            const isToday = D.same(d, TODAY);
            const gymClosed = rawEvents.some(e => _isGymClosed(e));
            const events = gymClosed ? rawEvents.filter(e => !(e.kind === 'practice' && e.team === 'athena')) : rawEvents;
            const eTtlColor = (e) => {
              if (e.kind === 'comp')   return 'var(--gold-soft)';
              if (e.kind === 'travel') return '#d0acff';
              if (e.kind === 'lucy')   return '#ffb7da';
              return 'var(--text)';
            };
            return (
              <div key={date} style={{ display: 'grid', gridTemplateColumns: '40px 1fr', gap: '0 10px', padding: '7px 0', borderTop: ri === 0 ? 'none' : '1px solid var(--line)' }}>
                <div style={{ textAlign: 'center', paddingTop: 1 }}>
                  <div style={{ font: '800 10px/1 "Barlow Condensed"', letterSpacing: '.15em', textTransform: 'uppercase', color: isToday ? 'var(--gold)' : 'var(--text-faint)' }}>
                    {D.dow(d)}
                  </div>
                  <div style={{ font: '400 20px/1 "Anton"', color: isToday ? 'var(--gold)' : 'var(--text)', marginTop: 2 }}>
                    {D.dom(d)}
                  </div>
                  {isToday && <div style={{ font: '800 8px/1 "Barlow Condensed"', letterSpacing: '.14em', textTransform: 'uppercase', color: 'var(--gold)', marginTop: 2 }}>Today</div>}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5, justifyContent: 'center', minWidth: 0, paddingTop: 1 }}>
                  {events.map((e, i) => {
                    if (_isGymClosed(e)) {
                      const r = _gymReason(e);
                      return <div key={i} style={{ fontSize: 13, fontStyle: 'italic', color: 'var(--gold-soft)', lineHeight: 1.4 }}>— gym closed —{r && ` ${r}`}</div>;
                    }
                    const sub = _travelMeta(e) ?? (e.location && !e.location.startsWith('Nor Cal Elite') ? e.location.split('\n')[0] : null);
                    return (
                      <div key={i} style={{ display: 'flex', alignItems: sub ? 'flex-start' : 'center', gap: 7, minHeight: 22 }}>
                        <span style={{ width: 10, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', ...(sub ? { marginTop: 4 } : {}) }}>
                          <i className={`dot ${e.kind === 'practice' ? (e.team === 'athena' ? 'practice practice--athena' : 'practice practice--electra') : e.kind}`}/>
                        </span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ font: '700 13px/1.2 "Barlow Condensed"', letterSpacing: '.03em', textTransform: 'uppercase', color: eTtlColor(e), overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{_travelTitle(e)}</div>
                          {sub && <div style={{ fontSize: 11.5, color: 'var(--text-faint)', marginTop: 1, lineHeight: 1.3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{sub}</div>}
                        </div>
                        {e.time && <div style={{ font: '600 11.5px/1 "JetBrains Mono"', color: 'var(--text-faint)', flexShrink: 0 }}>{e.time}</div>}
                      </div>
                    );
                  })}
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

  // Slide animation direction for the cal-page ('next' | 'prev' | null)
  const [animDir, setAnimDir] = React.useState(null);
  const pageRef = React.useRef(null);

  // Animate the grid out, then update state to slide new month in
  const changeMonthTo = (newIdx) => {
    if (newIdx < 0 || newIdx >= SEASON_MONTHS.length) return;
    const dir = newIdx > activeIdx ? 'next' : 'prev';
    const page = pageRef.current;
    if (page) {
      page.style.transition = 'transform 0.16s ease-in, opacity 0.16s';
      page.style.transform = dir === 'next' ? 'translateX(-30%)' : 'translateX(30%)';
      page.style.opacity = '0';
      setTimeout(() => { page.style.cssText = ''; setAnimDir(dir); setActiveIdx(newIdx); }, 160);
    } else {
      setAnimDir(dir); setActiveIdx(newIdx);
    }
  };

  // Live-drag touch swipe on the month grid
  const swipeRef = React.useRef(null);
  const handleTouchStart = (e) => {
    swipeRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const handleTouchMove = (e) => {
    if (!swipeRef.current || !pageRef.current) return;
    const dx = e.touches[0].clientX - swipeRef.current.x;
    const dy = e.touches[0].clientY - swipeRef.current.y;
    if (Math.abs(dx) > Math.abs(dy) + 5) {
      const rubber = (!canPrev && dx > 0) || (!canNext && dx < 0);
      const moved  = rubber ? dx * 0.15 : dx * 0.65;
      pageRef.current.style.transform  = `translateX(${moved}px)`;
      pageRef.current.style.transition  = 'none';
      pageRef.current.style.opacity     = `${Math.max(0.4, 1 - Math.abs(moved) / 260)}`;
    }
  };
  const handleTouchEnd = (e) => {
    if (!swipeRef.current) return;
    const dx = swipeRef.current.x - e.changedTouches[0].clientX;
    const dy = swipeRef.current.y - e.changedTouches[0].clientY;
    swipeRef.current = null;
    const page = pageRef.current;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 45) {
      if (dx > 0 && canNext) {
        if (page) { page.style.transition = 'transform 0.12s ease-in, opacity 0.12s'; page.style.transform = 'translateX(-45%)'; page.style.opacity = '0'; }
        setTimeout(() => { if (page) page.style.cssText = ''; setAnimDir('next'); setActiveIdx(activeIdx + 1); }, 120);
      } else if (dx < 0 && canPrev) {
        if (page) { page.style.transition = 'transform 0.12s ease-in, opacity 0.12s'; page.style.transform = 'translateX(45%)'; page.style.opacity = '0'; }
        setTimeout(() => { if (page) page.style.cssText = ''; setAnimDir('prev'); setActiveIdx(activeIdx - 1); }, 120);
      } else {
        if (page) { page.style.transition = 'transform 0.22s cubic-bezier(0.25,0.46,0.45,0.94), opacity 0.22s'; page.style.transform = ''; page.style.opacity = ''; }
      }
    } else {
      if (page) { page.style.transition = 'transform 0.15s ease-out, opacity 0.15s'; page.style.transform = ''; page.style.opacity = ''; }
    }
  };

  // Handler for tapping a comp/travel event — accepts direct compId or falls back to date lookup
  const tapComp = (iso, compId) => {
    const cid = compId || COMP_BY_DATE[iso];
    if (cid) onOpenComp(cid);
  };

  return (
    <div className="scr">
      {/* Sticky: screen header + month switcher + grid + legend */}
      <div className="cal-sticky">
        <ScreenHeader title="Season Calendar" sub="May 2026 – May 2027"/>
        <div className="cal-monthbar">
          <button className="mb-arr" onClick={() => changeMonthTo(activeIdx - 1)} aria-label="Previous month" disabled={!canPrev}>
            <Icon.Chev dir="left"/>
          </button>
          <div className="mb-name">
            {activeMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </div>
          <button
            className={`mb-today ${onCurrentMonth ? 'is-current' : ''}`}
            onClick={() => changeMonthTo(todayIdx)}
            disabled={onCurrentMonth}
            aria-label="Jump to today"
          >
            Today
          </button>
          <button className="mb-arr" onClick={() => changeMonthTo(activeIdx + 1)} aria-label="Next month" disabled={!canNext}>
            <Icon.Chev/>
          </button>
        </div>

        <div className="cal-track" onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd}>
          <div
            className={`cal-page${animDir ? ` anim-${animDir}` : ''}`}
            key={activeIdx}
            ref={pageRef}
            onAnimationEnd={() => setAnimDir(null)}
          >
            <MonthGrid month={activeMonth} byDate={byDate}/>
          </div>
        </div>

        <div className="cal-legend">
          <span><i className="dot comp"/> Comp</span>
          <span><i className="dot practice"/> Practice</span>
          <span><i className="dot travel"/> Travel</span>
          <span><i className="dot opengym"/> Gym</span>
          <span><i className="dot lucy"/> Lucy</span>
          <span><i className="dot other"/> Other</span>
        </div>
      </div>

      {/* Agenda scrolls beneath the sticky grid */}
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

// ─── Month agenda (compact flat list) ───────────────────────────────────────
function MonthAgenda({ month, byDate, isCurrentMonth, onTapComp }) {
  const year = month.getFullYear();
  const mon  = month.getMonth();
  const last = new Date(year, mon + 1, 0).getDate();
  const todayMid = new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate());

  const _iso = (d) => {
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
  };

  // Helper: filter events for a date — removes Athena practices on gym-closed days
  const filterEvents = (rawEvents) => {
    const gymClosed = rawEvents.some(e => _isGymClosed(e));
    return gymClosed ? rawEvents.filter(e => !(e.kind === 'practice' && e.team === 'athena')) : rawEvents;
  };

  const rows = [];
  // Always show the full month
  for (let n = 1; n <= last; n++) {
    const d = new Date(year, mon, n);
    const iso = _iso(d);
    const events = filterEvents(byDate[iso] || []);
    const isToday = D.same(d, TODAY);
    if (!events.length && !isToday) continue;
    rows.push({ d, iso, events, isToday, crossMonth: false });
  }
  // Extend into next month when < 14 days remain from today (current month only)
  if (isCurrentMonth) {
    const daysLeft = last - TODAY.getDate(); // days after today in this month
    if (daysLeft < 13) {
      for (let offset = daysLeft + 1; offset < 14; offset++) {
        const d = new Date(todayMid);
        d.setDate(todayMid.getDate() + offset);
        if (d.getMonth() === mon) continue;
        const iso = _iso(d);
        const events = filterEvents(byDate[iso] || []);
        if (!events.length) continue;
        rows.push({ d, iso, events, isToday: false, crossMonth: true });
      }
    }
  }

  // Pre-mark first cross-month row for a separator header
  let crossSeen = false;
  const markedRows = rows.map(row => {
    const showSep = row.crossMonth && !crossSeen;
    if (row.crossMonth) crossSeen = true;
    return { ...row, showSep };
  });

  // Auto-scroll to today on mount (or reset to top for other months)
  const todayRef = React.useRef(null);
  React.useEffect(() => {
    requestAnimationFrame(() => {
      const scrollEl = document.querySelector('.scroll');
      if (!scrollEl) return;
      const el = todayRef.current;
      if (el) {
        const stickyEl = scrollEl.querySelector('.cal-sticky');
        const headerBottom = stickyEl ? stickyEl.getBoundingClientRect().bottom : 0;
        const elTop = el.getBoundingClientRect().top;
        scrollEl.scrollTop = scrollEl.scrollTop + elTop - headerBottom - 4;
      } else {
        scrollEl.scrollTop = 0;
      }
    });
  }, []);

  if (markedRows.length === 0) {
    return (
      <div style={{ padding: '10px var(--pad-x) 0' }}>
        <div className="card empty-mini">No events this month.</div>
      </div>
    );
  }

  const eTtlColor = (e) => {
    if (e.kind === 'comp')   return 'var(--gold-soft)';
    if (e.kind === 'travel') return '#d0acff';
    if (e.kind === 'lucy')   return '#ffb7da';
    return 'var(--text)';
  };

  return (
    <div style={{ padding: '6px var(--pad-x) 0' }}>
      {markedRows.map(({ d, iso, events, isToday, crossMonth, showSep }, ri) => (
        <React.Fragment key={iso}>
          {showSep && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 0 6px' }}>
              <div style={{ flex: 1, height: 1, background: 'rgba(212,164,41,0.25)' }}/>
              <div style={{ font: '800 11px/1 "Barlow Condensed"', letterSpacing: '.2em', textTransform: 'uppercase', color: 'var(--gold-soft)' }}>
                {d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </div>
              <div style={{ flex: 1, height: 1, background: 'rgba(212,164,41,0.25)' }}/>
            </div>
          )}

          <div
            ref={isToday ? todayRef : undefined}
            style={{
              display: 'grid',
              gridTemplateColumns: '40px 1fr',
              gap: '0 10px',
              padding: '7px 0',
              borderTop: (ri === 0 || showSep) ? 'none' : '1px solid var(--line)',
            }}
          >
            {/* Date column */}
            <div style={{ textAlign: 'center', paddingTop: 1 }}>
              <div style={{ font: '800 10px/1 "Barlow Condensed"', letterSpacing: '.15em', textTransform: 'uppercase', color: isToday ? 'var(--gold)' : 'var(--text-faint)' }}>
                {D.dow(d)}
              </div>
              <div style={{ font: `400 ${crossMonth ? '17px' : '20px'}/1 'Anton'`, color: isToday ? 'var(--gold)' : crossMonth ? 'var(--text-dim)' : 'var(--text)', marginTop: 2 }}>
                {D.dom(d)}
              </div>
              {isToday && <div style={{ font: '800 8px/1 "Barlow Condensed"', letterSpacing: '.14em', textTransform: 'uppercase', color: 'var(--gold)', marginTop: 2 }}>Today</div>}
            </div>

            {/* Events column */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, justifyContent: 'center', minWidth: 0, paddingTop: 1 }}>
              {events.length === 0 ? (
                <div style={{ fontSize: 13, fontStyle: 'italic', color: 'var(--text-faint)' }}>Nothing scheduled</div>
              ) : events.map((e, i) => {
                if (_isGymClosed(e)) {
                  const r = _gymReason(e);
                  return (
                    <div key={i} style={{ fontSize: 13, fontStyle: 'italic', color: 'var(--gold-soft)', lineHeight: 1.4 }}>
                      — gym closed —{r && ` ${r}`}
                    </div>
                  );
                }
                const isLinked = e.kind === 'comp' || !!e.compId;
                const sub = _travelMeta(e) ?? (e.location && !e.location.startsWith('Nor Cal Elite') ? e.location.split('\n')[0] : null);
                return (
                  <div key={i}
                    onClick={isLinked ? () => onTapComp(iso, e.compId) : undefined}
                    style={{ display: 'flex', alignItems: sub ? 'flex-start' : 'center', gap: 7, cursor: isLinked ? 'pointer' : 'default', minHeight: 22 }}>
                    <span style={{ width: 10, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', ...(sub ? { marginTop: 4 } : {}) }}>
                      <i className={`dot ${e.kind === 'practice' ? (e.team === 'athena' ? 'practice practice--athena' : 'practice practice--electra') : e.kind}`}/>
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ font: '700 13px/1.2 "Barlow Condensed"', letterSpacing: '.03em', textTransform: 'uppercase', color: eTtlColor(e), overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {_travelTitle(e)}
                      </div>
                      {sub && <div style={{ fontSize: 11.5, color: 'var(--text-faint)', marginTop: 1, lineHeight: 1.3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{sub}</div>}
                    </div>
                    {e.time && <div style={{ font: '600 11.5px/1 "JetBrains Mono"', color: 'var(--text-faint)', flexShrink: 0 }}>{e.time}</div>}
                  </div>
                );
              })}
            </div>
          </div>
        </React.Fragment>
      ))}
    </div>
  );
}

// ============================================================
// COMPS LIST SCREEN
// ============================================================
function CompsScreen({ tweaks, onOpenComp, onOpenScore }) {
  const allComps = getCompetitions(tweaks);
  const active = allComps.filter(c => {
    const dts = D.days(TODAY, D.parse(c.date));
    const dte = D.days(TODAY, D.parse(c.endDate || c.date));
    return dts <= 0 && dte >= 0;
  });
  const activeIds = new Set(active.map(c => c.id));
  const upcoming = allComps.filter(c => !activeIds.has(c.id) && (c.status === 'upcoming' || c.status === 'live'));
  const past     = allComps.filter(c => c.status === 'past').sort((a, b) => b.date.localeCompare(a.date)); // newest first
  return (
    <div className="scr">
      <ScreenHeader title="Season Events" sub={`Electra · Athena · ${TEAM.season}`}/>

      {active.map(c => (
        <div key={c.id} style={{ cursor: 'pointer' }} onClick={() => onOpenComp(c.id)}>
          <CompHero
            comp={c}
            daysOut={D.days(TODAY, D.parse(c.date))}
            onOpenScoresheet={onOpenScore}
          />
        </div>
      ))}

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
                        : null
                    }
                  </div>
                  {!c.isShowcase && !c.isTest && (c.score != null || c.scoreAthena != null) && (() => {
                    const Res = ({ emoji, color, place, of, score }) => (
                      <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: 5, whiteSpace: 'nowrap' }}>
                        <span>{emoji}</span>
                        {place != null && <span style={{ color: 'var(--gold-soft)', fontWeight: 700 }}>{ord(place)}</span>}
                        {place != null && of != null && <span style={{ color: 'var(--text-faint)', fontSize: '0.85em' }}>of {of}</span>}
                        <span className="mono" style={{ color }}>{Number(score).toFixed(2)}</span>
                      </span>
                    );
                    return (
                      <div className="loc" style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 16px', marginTop: 4 }}>
                        {c.score != null && <Res emoji="⚡️" color="var(--volt)" place={c.placement} of={c.of} score={c.score}/>}
                        {c.scoreAthena != null && <Res emoji="⚔️" color="var(--athena)" place={c.placementAthena} of={c.ofAthena} score={c.scoreAthena}/>}
                      </div>
                    );
                  })()}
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
