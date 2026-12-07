/* detail.jsx — Competition detail screen with tabbed inner views */

function _linkHost(url) {
  try { const h = new URL(url).hostname.replace('www.', ''); return h.charAt(0).toUpperCase() + h.slice(1); }
  catch { return 'Varsity.com'; }
}

function CompDetail({ compId, onBack, onOpenScoresheet }) {
  const comp = COMPETITIONS.find(c => c.id === compId);
  const [tab, setTab] = usePersistentState(`ptr-detail-${compId}`, 'overview');

  if (!comp) return null;

  const startD = D.parse(comp.date);
  const endD   = D.parse(comp.endDate || comp.date);
  const daysOut = D.days(TODAY, startD);

  const tabs = [
    { id: 'overview',  label: 'Info' },
    { id: 'sched',     label: '👱🏻‍♀️ Schedule' },
    ...(comp.isShowcase ? [{ id: 'nce-teams', label: 'NCE Teams' }] : [{ id: 'div', label: 'Perf Times' }]),
  ];

  return (
    <div className="scr">
      <ScreenHeader
        title={comp.name}
        sub={`${comp.city} · ${D.mon(startD)} ${D.dom(startD)}–${D.dom(endD)}`}
        onBack={onBack}
      />

      {/* Hero strip for this comp */}
      <CompHero comp={comp} daysOut={daysOut} onOpenScoresheet={onOpenScoresheet}/>

      {/* Tab bar */}
      <div className="tabs">
        {tabs.map(t => (
          <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === 'overview'  && <CompOverview comp={comp}/>}
      {tab === 'sched'     && <CompSchedule comp={comp}/>}
      {tab === 'div'       && <CompDivision comp={comp}/>}
      {tab === 'nce-teams' && <ShowcaseTeams comp={comp}/>}
    </div>
  );
}

// ─── hero strip on detail ────────────────────────────────────
function CompHero({ comp, daysOut, onOpenScoresheet }) {
  const startD = D.parse(comp.date);
  const endD   = D.parse(comp.endDate || comp.date);
  const isTwoDay  = !!comp.endDate && comp.endDate !== comp.date;
  const daysToEnd = D.days(TODAY, endD);
  const isActive  = daysOut <= 0 && daysToEnd >= 0;
  const isPastDone = daysToEnd < 0 || comp.status === 'past';
  const dayNum    = isActive ? (1 - daysOut) : null;
  const dateRange = (() => {
    if (!comp.endDate || comp.endDate === comp.date) return `${D.mon(startD)} ${D.dom(startD)}`;
    if (startD.getMonth() === endD.getMonth()) return `${D.mon(startD)} ${D.dom(startD)}–${D.dom(endD)}`;
    return `${D.mon(startD)} ${D.dom(startD)}–${D.mon(endD)} ${D.dom(endD)}`;
  })();
  const eyebrow = comp.isShowcase
    ? (isPastDone ? `${dateRange} · COMPLETE` : isActive ? (dayNum > 1 ? `SHOWCASE DAY ${dayNum}` : 'SHOWCASE DAY') : dateRange)
    : (isActive ? (isTwoDay ? `COMPETITION DAY ${dayNum}` : 'COMPETITION DAY') : isPastDone ? `${dateRange} · COMPLETE` : dateRange);
  return (
    <div style={{ margin: '0 var(--pad-x) 14px' }}>
      <div className="card grunge" style={{ padding: 14, position: 'relative', overflow: 'hidden', ...(comp.isShowcase ? { outline: '1.5px dotted rgba(212,164,41,0.55)', outlineOffset: '-1px' } : {}) }}>
        <div className="chevron-bg"/>
        <div style={{ position: 'relative', zIndex: 2, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ flex: 1 }}>
            <div className="eyebrow" style={{ color: 'var(--gold-soft)' }}>
              {eyebrow}
            </div>
            <div style={{ font: '400 26px/1 Anton', textTransform: 'uppercase', marginTop: 6, color: 'var(--text)' }}>
              {comp.name}
            </div>
            <div style={{ fontSize: 14, color: 'var(--text-dim)', marginTop: 6, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Icon.Pin/> {comp.venue || comp.city}
              </span>
              {comp.mat && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Icon.Bolt s={12}/> {comp.mat}</span>}
            </div>
          </div>
        </div>
        {onOpenScoresheet && (() => {
          const hasE = typeof SCORESHEETS !== 'undefined' && !!SCORESHEETS[comp.id]?.electra;
          const hasA = !!comp.scoreAthena;
          if (!hasE && !hasA) return null;
          return (
            <button onClick={e => { e.stopPropagation(); onOpenScoresheet(comp.id, hasE ? 'electra' : 'athena'); }} className="btn ghost block" style={{ marginTop: 10, position: 'relative', zIndex: 2 }}>
              <Icon.Trophy s={14}/> View Scores
            </button>
          );
        })()}
      </div>
    </div>
  );
}

// ─── Overview tab ────────────────────────────────────────────
function CompOverview({ comp }) {
  const t = comp.travel;

  const perfTime      = comp.performance           && new Date(comp.performance);
  const perf2Time     = comp.day2Performance       && new Date(comp.day2Performance);
  const perfTimeA     = comp.performanceAthena     && new Date(comp.performanceAthena);
  const perf2TimeA    = comp.day2PerformanceAthena && new Date(comp.day2PerformanceAthena);
  const awardsTime    = comp.awards                && new Date(comp.awards);
  const awardsTimeA   = comp.awardsAthena          && new Date(comp.awardsAthena);
  const isTwoDay      = !!comp.endDate && comp.endDate !== comp.date;
  const fmtTime = (d) => d ? d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '—';
  const fmtDow  = (d) => d ? d.toLocaleDateString('en-US', { weekday: 'short' }) : '';

  const PerfKV = ({ label, electraTime, athenaTime, sub }) => {
    const e = { emoji: '⚡️', color: 'var(--volt)', time: electraTime };
    const a = { emoji: '⚔️', color: 'var(--athena)', time: athenaTime };
    const rows = (electraTime && athenaTime) ? (electraTime <= athenaTime ? [e, a] : [a, e])
               : (athenaTime && !electraTime) ? [a, e] : [e, a];
    return (
      <div className="kv">
        <div className="k">{label}</div>
        <div className="v" style={{ font: '700 14px/1.3 "Barlow Condensed"', letterSpacing: '.03em', marginTop: 8, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {rows.map(r => (
            <span key={r.emoji} style={{ color: r.color }}>{r.emoji} {r.time ? fmtTime(r.time) : 'TBA'}</span>
          ))}
          <small style={{ font: '500 12px/1.3 "Manrope"', color: 'var(--text-dim)', marginTop: 2 }}>{sub || 'Stage TBA'}</small>
        </div>
      </div>
    );
  };

  const TimesKV = () => {
    if (!(perfTime || perf2Time || awardsTime || awardsTimeA || perfTimeA || perf2TimeA)) return null;
    if (isTwoDay) {
      const sections = [
        {
          label: `${fmtDow(D.parse(comp.date)).toUpperCase()} · Day 1`,
          items: [
            perfTimeA && { emoji: '⚔️', color: 'var(--athena)', time: perfTimeA, award: false, stage: comp.mat },
            perfTime  && { emoji: '⚡️', color: 'var(--volt)',   time: perfTime,  award: false, stage: comp.mat },
          ].filter(Boolean).sort((a, b) => a.time - b.time),
        },
        {
          label: `${fmtDow(D.parse(comp.endDate)).toUpperCase()} · Day 2`,
          items: [
            perf2TimeA  && { emoji: '⚔️', color: 'var(--athena)', time: perf2TimeA,  award: false, stage: comp.mat },
            perf2Time   && { emoji: '⚡️', color: 'var(--volt)',   time: perf2Time,   award: false, stage: comp.mat },
            awardsTimeA && { emoji: '🏆', color: 'var(--athena)', time: awardsTimeA, award: true,  stage: comp.awardsVenue || comp.mat },
            awardsTime  && { emoji: '🏆', color: 'var(--volt)',   time: awardsTime,  award: true,  stage: comp.awardsVenue || comp.mat },
          ].filter(Boolean).sort((a, b) => a.time - b.time),
        },
      ].filter(s => s.items.length > 0);
      return (
        <div style={{ padding: '0 var(--pad-x)' }}>
          <div className="card" style={{ padding: 0 }}>
            {sections.map((sec, si) => (
              <React.Fragment key={si}>
                <div style={{ padding: '7px 12px', background: 'rgba(255,235,180,0.03)', borderTop: si > 0 ? '1px solid var(--line)' : 0, borderBottom: '1px solid var(--line)' }}>
                  <span style={{ font: '800 13px/1 "Barlow Condensed"', letterSpacing: '.16em', textTransform: 'uppercase', color: 'var(--text-faint)' }}>{sec.label}</span>
                </div>
                {sec.items.map((r, i) => (
                  <div key={i} style={{ display: 'grid', gridTemplateColumns: '64px 1fr auto', gap: 10, alignItems: 'center', padding: '11px 12px', borderTop: i > 0 ? '1px solid var(--line)' : 0 }}>
                    <div style={{ font: '700 15px/1 "Barlow Condensed"', letterSpacing: '.02em', color: 'var(--text-dim)' }}>{fmtTime(r.time)}</div>
                    <div style={{ font: '700 16px/1 "Barlow Condensed"', letterSpacing: '.04em', textTransform: 'uppercase', color: r.color }}>{r.emoji} {r.award ? 'Awards' : 'Performance'}</div>
                    {r.stage && <div style={{ font: '500 12px/1 "Manrope"', color: 'var(--text-faint)', textAlign: 'right' }}>{r.stage}</div>}
                  </div>
                ))}
              </React.Fragment>
            ))}
          </div>
        </div>
      );
    }
    return (
      <div className="kvs">
        <PerfKV label="Performance" electraTime={perfTime} athenaTime={perfTimeA} sub={comp.mat ? `${fmtDow(D.parse(comp.date))} · ${comp.mat}` : fmtDow(D.parse(comp.date))}/>
        <PerfKV label="Awards" electraTime={awardsTime} athenaTime={awardsTimeA} sub={comp.awardsVenue}/>
      </div>
    );
  };

  if (!t) {
    const hasVenue     = !!comp.venue;
    const hasItinerary = !!comp.lucyItinerary;
    const hasVarsity   = !!comp.varsityUrl;
    const varsityOnly  = hasVarsity && !hasVenue && !hasItinerary;
    const hasTimesData = !!(perfTime || perf2Time || awardsTime || awardsTimeA || perfTimeA || perf2TimeA);
    return (
      <>
        <TimesKV/>
        {!hasVenue && !hasItinerary && !hasVarsity && !perfTime && !perfTimeA && (
          <div className="section" style={{ paddingTop: 0 }}>
            <div className="card empty-mini">
              Comp details will be released closer to the event.
            </div>
          </div>
        )}
        {comp.lucyItinerary && (
          <div className="section" style={{ paddingTop: hasTimesData ? 12 : 0 }}>
            <h2><span className="title">Lucy's Itinerary</span></h2>
            {comp.lucyItinerary.flights && (
              <div className="card" style={{ padding: 14 }}>
                {comp.lucyItinerary.flights.outbound && (
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(93,175,255,0.13)', border: '1px solid rgba(93,175,255,0.3)', display: 'grid', placeItems: 'center', flexShrink: 0, fontSize: 20, lineHeight: 1 }}>🛫</div>
                    <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '52px 1fr auto', gap: '0 8px', alignItems: 'center' }}>
                      <div>
                        <div style={{ font: '800 12px/1 "Barlow Condensed"', textTransform: 'uppercase', letterSpacing: '.12em', color: 'var(--text-faint)' }}>{comp.lucyItinerary.flights.outbound.date.split(' ')[0]}</div>
                        <div style={{ font: '700 16px/1 "Barlow Condensed"', textTransform: 'uppercase', letterSpacing: '.04em', color: 'var(--text-dim)', marginTop: 4 }}>{comp.lucyItinerary.flights.outbound.date.split(' ').slice(1).join(' ')}</div>
                      </div>
                      <div style={{ font: '400 26px/1 Anton', textTransform: 'uppercase', color: 'var(--text)', letterSpacing: '.02em' }}>{comp.lucyItinerary.flights.outbound.from} → {comp.lucyItinerary.flights.outbound.to}</div>
                      <div style={{ font: '700 18px/1 "Barlow Condensed"', color: 'var(--text-dim)', letterSpacing: '.04em', textAlign: 'right' }}>{comp.lucyItinerary.flights.outbound.depart}</div>
                    </div>
                  </div>
                )}
                {comp.lucyItinerary.flights.outbound && comp.lucyItinerary.flights.ret && (
                  <div style={{ height: 1, background: 'var(--line)', margin: '12px 0' }}/>
                )}
                {comp.lucyItinerary.flights.ret && (
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(93,175,255,0.13)', border: '1px solid rgba(93,175,255,0.3)', display: 'grid', placeItems: 'center', flexShrink: 0, fontSize: 20, lineHeight: 1 }}>🛬</div>
                    <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '52px 1fr auto', gap: '0 8px', alignItems: 'center' }}>
                      <div>
                        <div style={{ font: '800 12px/1 "Barlow Condensed"', textTransform: 'uppercase', letterSpacing: '.12em', color: 'var(--text-faint)' }}>{comp.lucyItinerary.flights.ret.date.split(' ')[0]}</div>
                        <div style={{ font: '700 16px/1 "Barlow Condensed"', textTransform: 'uppercase', letterSpacing: '.04em', color: 'var(--text-dim)', marginTop: 4 }}>{comp.lucyItinerary.flights.ret.date.split(' ').slice(1).join(' ')}</div>
                      </div>
                      <div style={{ font: '400 26px/1 Anton', textTransform: 'uppercase', color: 'var(--text)', letterSpacing: '.02em' }}>{comp.lucyItinerary.flights.ret.from} → {comp.lucyItinerary.flights.ret.to}</div>
                      <div style={{ font: '700 18px/1 "Barlow Condensed"', color: 'var(--text-dim)', letterSpacing: '.04em', textAlign: 'right' }}>{comp.lucyItinerary.flights.ret.depart}</div>
                    </div>
                  </div>
                )}
              </div>
            )}
            {comp.lucyItinerary.hotel && (
              <div className="card" style={{ padding: 14, marginTop: 8 }}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(212,164,41,0.13)', border: '1px solid rgba(212,164,41,0.3)', display: 'grid', placeItems: 'center', fontSize: 18, flexShrink: 0 }}>🏨</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ font: '700 16px/1.2 "Barlow Condensed"', textTransform: 'uppercase', letterSpacing: '.04em' }}>{comp.lucyItinerary.hotel.name}</div>
                    {comp.lucyItinerary.hotel.address && <div style={{ fontSize: 13, color: 'var(--text-dim)', marginTop: 3 }}>{comp.lucyItinerary.hotel.address}</div>}
                    <div style={{ fontSize: 13, color: 'var(--text-dim)', marginTop: 4 }}>Check-in {comp.lucyItinerary.hotel.checkIn} · Check-out {comp.lucyItinerary.hotel.checkOut}</div>
                    {comp.lucyItinerary.hotel.distToVenue && <div style={{ fontSize: 13, color: 'var(--text-dim)', marginTop: 4 }}>{comp.lucyItinerary.hotel.distToVenue} from venue</div>}
                  </div>
                </div>
                {comp.lucyItinerary.hotel.mapUrl && (
                  <a className="btn ghost block" href={comp.lucyItinerary.hotel.mapUrl} target="_blank" rel="noopener" style={{ marginTop: 10, textDecoration: 'none' }}>
                    <Icon.Drive/> Open in Maps
                  </a>
                )}
              </div>
            )}
          </div>
        )}
        {comp.venue && (
          <div className="section" style={{ paddingTop: (hasItinerary || hasTimesData) ? 12 : 0 }}>
            <h2><span className="title">Venue</span></h2>
            <div className="card" style={{ padding: 14 }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(214,244,61,0.08)', border: '1px solid rgba(214,244,61,0.2)', display: 'grid', placeItems: 'center', fontSize: 18, flexShrink: 0 }}>🏢</div>
                <div>
                  <div style={{ font: '700 15px/1.2 "Barlow Condensed"', textTransform: 'uppercase', letterSpacing: '.04em' }}>{comp.venue}</div>
                  <div style={{ fontSize: 13, color: 'var(--text-dim)', marginTop: 3 }}>{comp.city}</div>
                  {comp.travel?.drive && <div style={{ fontSize: 13, color: 'var(--text-dim)', marginTop: 3 }}>{comp.travel.drive}</div>}
                </div>
              </div>
              <a className="btn ghost block" href={`https://maps.apple.com/?q=${encodeURIComponent(comp.venue + ', ' + comp.city)}`} target="_blank" rel="noopener" style={{ marginTop: 12, textDecoration: 'none' }}>
                <Icon.Drive/> Open in Maps
              </a>
            </div>
          </div>
        )}
        {comp.varsityUrl && (
          <div className="section" style={{ paddingTop: (varsityOnly && !hasTimesData) ? 0 : 12 }}>
            {!varsityOnly && <h2><span className="title">Learn More</span></h2>}
            <div className="card" style={{ padding: 14 }}>
              <a className="btn ghost block" href={comp.varsityUrl} target="_blank" rel="noopener" style={{ textDecoration: 'none' }}>
                <Icon.External/> View on {_linkHost(comp.varsityUrl)}
              </a>
            </div>
          </div>
        )}
        <div style={{ height: 24 }}/>
      </>
    );
  }
  return (
    <>
      <TimesKV/>

      {/* Lucy's Itinerary */}
      {comp.lucyItinerary && (
        <div className="section" style={{ paddingTop: 18 }}>
          <h2><span className="title">Lucy's Itinerary</span></h2>

          {comp.lucyItinerary.flights && (
            <div className="card" style={{ padding: 14 }}>
              {comp.lucyItinerary.flights.outbound && (
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(93,175,255,0.13)', border: '1px solid rgba(93,175,255,0.3)', display: 'grid', placeItems: 'center', flexShrink: 0, fontSize: 20, lineHeight: 1 }}>🛫</div>
                  <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '52px 1fr auto', gap: '0 8px', alignItems: 'center' }}>
                    <div>
                      <div style={{ font: '800 12px/1 "Barlow Condensed"', textTransform: 'uppercase', letterSpacing: '.12em', color: 'var(--text-faint)' }}>{comp.lucyItinerary.flights.outbound.date.split(' ')[0]}</div>
                      <div style={{ font: '700 16px/1 "Barlow Condensed"', textTransform: 'uppercase', letterSpacing: '.04em', color: 'var(--text-dim)', marginTop: 4 }}>{comp.lucyItinerary.flights.outbound.date.split(' ').slice(1).join(' ')}</div>
                    </div>
                    <div style={{ font: '400 26px/1 Anton', textTransform: 'uppercase', color: 'var(--text)', letterSpacing: '.02em' }}>{comp.lucyItinerary.flights.outbound.from} → {comp.lucyItinerary.flights.outbound.to}</div>
                    <div style={{ font: '700 18px/1 "Barlow Condensed"', color: 'var(--text-dim)', letterSpacing: '.04em', textAlign: 'right' }}>{comp.lucyItinerary.flights.outbound.depart}</div>
                  </div>
                </div>
              )}
              {comp.lucyItinerary.flights.outbound && comp.lucyItinerary.flights.ret && (
                <div style={{ height: 1, background: 'var(--line)', margin: '12px 0' }}/>
              )}
              {comp.lucyItinerary.flights.ret && (
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(93,175,255,0.13)', border: '1px solid rgba(93,175,255,0.3)', display: 'grid', placeItems: 'center', flexShrink: 0, fontSize: 20, lineHeight: 1 }}>🛬</div>
                  <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '52px 1fr auto', gap: '0 8px', alignItems: 'center' }}>
                    <div>
                      <div style={{ font: '800 12px/1 "Barlow Condensed"', textTransform: 'uppercase', letterSpacing: '.12em', color: 'var(--text-faint)' }}>{comp.lucyItinerary.flights.ret.date.split(' ')[0]}</div>
                      <div style={{ font: '700 16px/1 "Barlow Condensed"', textTransform: 'uppercase', letterSpacing: '.04em', color: 'var(--text-dim)', marginTop: 4 }}>{comp.lucyItinerary.flights.ret.date.split(' ').slice(1).join(' ')}</div>
                    </div>
                    <div style={{ font: '400 26px/1 Anton', textTransform: 'uppercase', color: 'var(--text)', letterSpacing: '.02em' }}>{comp.lucyItinerary.flights.ret.from} → {comp.lucyItinerary.flights.ret.to}</div>
                    <div style={{ font: '700 18px/1 "Barlow Condensed"', color: 'var(--text-dim)', letterSpacing: '.04em', textAlign: 'right' }}>{comp.lucyItinerary.flights.ret.depart}</div>
                  </div>
                </div>
              )}
            </div>
          )}

          {comp.lucyItinerary.hotel && (
            <div className="card" style={{ padding: 14, marginTop: 8 }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(212,164,41,0.13)', border: '1px solid rgba(212,164,41,0.3)', display: 'grid', placeItems: 'center', fontSize: 18, flexShrink: 0 }}>
                  🏨
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ font: '700 16px/1.2 "Barlow Condensed"', textTransform: 'uppercase', letterSpacing: '.04em' }}>{comp.lucyItinerary.hotel.name}</div>
                  {comp.lucyItinerary.hotel.address && <div style={{ fontSize: 13, color: 'var(--text-dim)', marginTop: 3 }}>{comp.lucyItinerary.hotel.address}</div>}
                  <div style={{ fontSize: 13, color: 'var(--text-dim)', marginTop: 4 }}>Check-in {comp.lucyItinerary.hotel.checkIn} · Check-out {comp.lucyItinerary.hotel.checkOut}</div>
                  {comp.lucyItinerary.hotel.distToVenue && <div style={{ fontSize: 13, color: 'var(--text-dim)', marginTop: 4 }}>{comp.lucyItinerary.hotel.distToVenue} from venue</div>}
                </div>
              </div>
              {comp.lucyItinerary.hotel.mapUrl && (
                <a className="btn ghost block" href={comp.lucyItinerary.hotel.mapUrl} target="_blank" rel="noopener" style={{ marginTop: 10, textDecoration: 'none' }}>
                  <Icon.Drive/> Open in Maps
                </a>
              )}
            </div>
          )}
        </div>
      )}

      {/* Hotel block → TTS link */}
      {t.ttsUrl && (
        <div className="section" style={{ paddingTop: 12 }}>
          <h2><span className="title">Hotel Block</span></h2>
          <div className="card" style={{ padding: 14 }}>
            <a href={t.ttsUrl} target="_blank" rel="noopener" className="btn ghost block" style={{ textDecoration: 'none' }}>
              🏨 Book through TTS
            </a>
          </div>
        </div>
      )}

      {/* Venue */}
      <div className="section" style={{ paddingTop: 12 }}>
        <h2><span className="title">Venue</span></h2>
        <div className="card" style={{ padding: 14 }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(214,244,61,0.13)', border: '1px solid rgba(214,244,61,0.3)', display: 'grid', placeItems: 'center', fontSize: 18, flexShrink: 0 }}>
              🏢
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ font: '700 16px/1.2 "Barlow Condensed"', textTransform: 'uppercase', letterSpacing: '.04em' }}>{comp.venue}</div>
              {t.venueAddress && <div style={{ fontSize: 13, color: 'var(--text-dim)', marginTop: 3 }}>{t.venueAddress}</div>}
              {t.drive && <div style={{ fontSize: 13, color: 'var(--text-dim)', marginTop: 3 }}>{t.drive}</div>}
              {t.parking && <div style={{ fontSize: 13, color: 'var(--text-dim)', marginTop: 8 }}><b style={{ color: 'var(--text)' }}>Parking:</b> {t.parking}</div>}
            </div>
          </div>
          <a className="btn ghost block" href={`https://maps.apple.com/?q=${encodeURIComponent(comp.venue + ', ' + comp.city)}`} target="_blank" rel="noopener" style={{ marginTop: 12, textDecoration: 'none' }}>
            <Icon.Drive/> Open in Maps
          </a>
        </div>
        {t.spectators && (
          <div className="card" style={{ padding: 14, marginTop: 8 }}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(255,170,50,0.13)', border: '1px solid rgba(255,170,50,0.3)', display: 'grid', placeItems: 'center', fontSize: 18, flexShrink: 0 }}>🎟️</div>
              <div style={{ flex: 1 }}>
                <div style={{ font: '700 16px/1.2 "Barlow Condensed"', textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: 5 }}>Spectator Pass</div>
                <div style={{ fontSize: 14, color: 'var(--text-dim)' }}>{t.spectators.dayPrice} per day · {t.spectators.weekendPrice} per weekend</div>
              </div>
            </div>
            {t.spectators.ticketUrl && (
              <a className="btn ghost block" href={t.spectators.ticketUrl} target="_blank" rel="noopener" style={{ marginTop: 10, textDecoration: 'none' }}>
                <Icon.External/> Buy Tickets
              </a>
            )}
          </div>
        )}
      </div>

      {/* Learn More */}
      {comp.varsityUrl && (
        <div className="section" style={{ paddingTop: 12 }}>
          <h2><span className="title">Learn More</span></h2>
          <div className="card" style={{ padding: 14 }}>
            <a className="btn ghost block" href={comp.varsityUrl} target="_blank" rel="noopener" style={{ textDecoration: 'none' }}>
              <Icon.External/> View on Varsity.com
            </a>
          </div>
        </div>
      )}
      <div style={{ height: 24 }}/>
    </>
  );
}

// ─── Schedule tab ─────────────────────────────────────────
function CompSchedule({ comp }) {
  const [day, setDay] = React.useState('day1');

  if (!comp.schedule) {
    return (
      <div className="section" style={{ paddingTop: 0 }}>
        <div className="card empty-mini">
          Day-of schedules will be released closer to the event.
        </div>
      </div>
    );
  }

  const isTwoDay = !Array.isArray(comp.schedule) && (comp.schedule.day1 || comp.schedule.day2);

  if (!isTwoDay) {
    return <ScheduleDay rows={comp.schedule} isShowcase={comp.isShowcase}/>;
  }

  const startD  = D.parse(comp.date);
  const endD    = D.parse(comp.endDate || comp.date);
  const dateD   = day === 'day1' ? startD : endD;
  const rows    = (day === 'day1' ? comp.schedule.day1 : comp.schedule.day2) || [];
  const dayLabel = `${D.dow(dateD)} ${D.mon(dateD)} ${D.dom(dateD)}`;

  const toggle = (
    <div style={{ display: 'flex', background: 'rgba(255,255,255,0.07)', border: '1px solid var(--line)', borderRadius: 8, padding: 2, marginLeft: 'auto' }}>
      {['day1', 'day2'].map(d => (
        <button key={d} onClick={() => setDay(d)} style={{
          appearance: 'none', border: 'none', cursor: 'pointer',
          height: 28, paddingInline: 11, borderRadius: 6,
          background: day === d ? '#d4a429' : 'transparent',
          color: day === d ? '#0a0907' : 'rgba(245,240,227,0.40)',
          font: '800 13px/1 "Barlow Condensed"', letterSpacing: '.12em', textTransform: 'uppercase',
        }}>
          {d === 'day1' ? 'D1' : 'D2'}
        </button>
      ))}
    </div>
  );

  if (rows.length === 0) {
    return (
      <div className="section" style={{ paddingTop: 4 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <h2 style={{ marginBottom: 0 }}><span className="title">{dayLabel}</span></h2>
          {toggle}
        </div>
        <div className="card empty-mini">Day {day === 'day1' ? '1' : '2'} schedule not yet available.</div>
        <div style={{ height: 24 }}/>
      </div>
    );
  }

  return <ScheduleDay label={dayLabel} rows={rows} isShowcase={comp.isShowcase} toggle={toggle}/>;
}

function ScheduleDay({ label, rows, isShowcase, toggle }) {
  const visibleRows = isShowcase ? rows.filter(s => {
    const w = s.what.toLowerCase();
    return w.includes('team call') || w.includes('dismissal') || w.includes('arrival')
      || w.includes('electra') || s.what.includes('⚡')
      || w === 'athena';
  }) : rows;

  return (
    <div className="section" style={{ paddingTop: label ? 4 : 0 }}>
      {label && (
        toggle
          ? <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <h2 style={{ marginBottom: 0 }}><span className="title">{label}</span></h2>
              {toggle}
            </div>
          : <h2 style={{ marginBottom: 8 }}><span className="title">{label}</span></h2>
      )}
      <div className="card" style={{ padding: '4px 12px' }}>
        {visibleRows.map((s, i) => {
          const isElectra  = isShowcase && (s.what.toLowerCase().includes('electra') || s.what.includes('⚡'));
          const isAthena   = isShowcase && s.what.toLowerCase() === 'athena';
          const highlight  = s.what.startsWith('PERFORMANCE') || s.what.startsWith('AWARDS') || isElectra || isAthena;
          const teamColor  = isElectra ? 'var(--volt)' : isAthena ? 'var(--athena)' : (s.team === 'athena' ? 'var(--athena)' : s.team === 'electra' ? 'var(--volt)' : 'var(--text)');
          const teamEmoji  = (isElectra || s.team === 'electra') ? '⚡️' : (isAthena || s.team === 'athena') ? '⚔️' : '';
          const teamName   = s.team === 'athena' ? 'Athena' : s.team === 'electra' ? 'Electra' : '';
          const isArrive   = s.what.toLowerCase() === 'arrive';
          const accent     = highlight ? teamColor : 'var(--text)';
          const timeColor  = highlight ? teamColor : 'var(--text-dim)';
          const rowLabel   = isElectra ? '⚡️ Electra'
                           : isAthena  ? '⚔️ Athena'
                           : (s.what.startsWith('PERFORMANCE') || s.what.startsWith('AWARDS'))
                             ? (teamEmoji ? teamEmoji + ' ' : '') + s.what
                           : (!isArrive && teamEmoji)
                             ? teamEmoji + ' ' + s.what
                           : s.what;
          return (
            <div key={i} style={{
              display: 'grid', gridTemplateColumns: '72px 1fr', gap: 10, alignItems: 'center',
              padding: '12px 0', borderTop: i === 0 ? 0 : '1px solid var(--line)',
            }}>
              {/* muted dims only the text, not the row divider */}
              <div className="mono" style={{ fontSize: 15, color: timeColor, fontWeight: 700, whiteSpace: 'nowrap', opacity: s.muted ? 0.28 : 1 }}>{s.t}</div>
              <div style={{ minWidth: 0, opacity: s.muted ? 0.28 : 1 }}>
                <div style={{ font: '700 15px/1.2 "Barlow Condensed"', letterSpacing: '.03em', textTransform: 'uppercase', color: accent }}>{rowLabel}</div>
                <div style={{ fontSize: 13, color: 'var(--text-dim)', marginTop: 3 }}>{s.who}</div>
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ height: 24 }}/>
    </div>
  );
}

// ─── Docs tab ────────────────────────────────────────────
function CompDocs({ comp }) {
  if (!comp.docs || comp.docs.length === 0) {
    return (
      <div className="section" style={{ paddingTop: 0 }}>
        <div className="card empty-mini">
          Documents will be added as they become available.
        </div>
      </div>
    );
  }
  return (
    <div className="section" style={{ paddingTop: 0 }}>
      <div className="eyebrow" style={{ marginBottom: 10 }}>From the Gym · {comp.docs.length} files</div>
      {comp.docs.map((d, i) => (
        <div key={i} className="doc-row">
          <div className="pdf-icon"/>
          <div className="info">
            <div className="nm">{d.name}</div>
            <div className="mt">{d.size} · Updated {d.updated}</div>
          </div>
          <div style={{ color: 'var(--volt)' }}>
            <Icon.Dl/>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Division tab ───────────────────────────────────────
function CompDivision({ comp }) {
  const [day, setDay] = React.useState('day1');

  const hasElectra = !!(comp.division?.teams?.length);
  const hasAthena  = !!(comp.divisionAthena?.teams?.length);

  if (!hasElectra && !hasAthena) {
    return (
      <div className="section" style={{ paddingTop: 0 }}>
        <div className="card empty-mini">
          Division roster becomes available ~3 days before event.
        </div>
      </div>
    );
  }

  const isStructural2Day = !!(comp.endDate && comp.endDate !== comp.date);
  const hasSlot2 = (comp.division?.teams || []).some(t => t.slot2) || (comp.divisionAthena?.teams || []).some(t => t.slot2);
  const hasTwoDay = isStructural2Day || hasSlot2;

  const parseMin = (s) => {
    if (!s) return 9999;
    const m = s.match(/^(\d+):(\d+)(am|pm)$/i);
    if (!m) return 9999;
    let h = parseInt(m[1]), min = parseInt(m[2]), p = m[3].toLowerCase();
    if (p === 'pm' && h !== 12) h += 12;
    if (p === 'am' && h === 12) h = 0;
    return h * 60 + min;
  };

  const sortTeams = (teams) => [...teams].sort((a, b) => {
    const ta = day === 'day2' ? parseMin(a.slot2 || a.slot) : parseMin(a.slot);
    const tb = day === 'day2' ? parseMin(b.slot2 || b.slot) : parseMin(b.slot);
    return ta - tb;
  });

  const toggle = hasTwoDay ? (
    <div style={{ display: 'flex', background: 'rgba(255,255,255,0.07)', border: '1px solid var(--line)', borderRadius: 8, padding: 2, marginLeft: 'auto' }}>
      {['day1', 'day2'].map(d => (
        <button key={d} onClick={() => setDay(d)} style={{
          appearance: 'none', border: 'none', cursor: 'pointer',
          height: 28, paddingInline: 11, borderRadius: 6,
          background: day === d ? '#d4a429' : 'transparent',
          color: day === d ? '#0a0907' : 'rgba(245,240,227,0.40)',
          font: '800 13px/1 "Barlow Condensed"', letterSpacing: '.12em', textTransform: 'uppercase',
        }}>
          {d === 'day1' ? 'D1' : 'D2'}
        </button>
      ))}
    </div>
  ) : null;

  const DivSection = ({ teams, label, teamCount, accentColor, showToggle, usMatch }) => {
    const sorted = sortTeams(teams);
    return (
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <div style={{ font: '800 18px/1 "Barlow Condensed"', textTransform: 'uppercase', letterSpacing: '.08em', color: accentColor }}>{label}</div>
          <div style={{ font: '700 13px/1 "Barlow Condensed"', textTransform: 'uppercase', letterSpacing: '.16em', color: 'var(--text-faint)' }}>{teamCount} Teams</div>
          {showToggle && toggle}
        </div>
        <div className="card" style={{ padding: 0 }}>
          {sorted.map((t, i) => {
            const sep  = t.name ? t.name.indexOf(' - ') : -1;
            const gym  = sep > 0 ? t.name.slice(0, sep) : (t.gym || '');
            const nm   = sep > 0 ? t.name.slice(sep + 3) : (t.name || '');
            const isUs = t.us || (usMatch && nm.toLowerCase().includes(usMatch.toLowerCase()));
            return (
              <div key={t.id || i} className={`team-row ${isUs ? 'us' : ''}`}>
                <div className="badge" style={isUs ? { background: accentColor, borderColor: accentColor, color: 'var(--bg)' } : {}}>{i + 1}</div>
                <div className="info">
                  <div className="nm" style={isUs ? { color: accentColor } : undefined}>{nm}</div>
                </div>
                <div className="time">{day === 'day2' ? (t.slot2 || '—') : t.slot}</div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="section" style={{ paddingTop: 0 }}>
      {hasAthena && (
        <DivSection teams={comp.divisionAthena.teams} label={comp.divisionAthena.label || 'L1 Senior Medium'} teamCount={comp.divisionAthena.teams.length} accentColor="var(--athena)" showToggle={hasTwoDay} usMatch="Athena"/>
      )}
      {hasElectra && (
        <DivSection teams={comp.division.teams} label={comp.division.label || TEAM.division} teamCount={comp.division.teams.length} accentColor="var(--volt)" showToggle={hasTwoDay} usMatch="Electra"/>
      )}
      {comp.division?.allNce && (() => {
        const nceTeams = (day === 'day1' ? comp.division.allNce.day1 : comp.division.allNce.day2) || [];
        return (
          <div style={{ marginBottom: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <div style={{ font: '800 18px/1 "Barlow Condensed"', textTransform: 'uppercase', letterSpacing: '.08em', color: 'var(--gold-soft)' }}>All NCE Teams</div>
              <div style={{ font: '700 13px/1 "Barlow Condensed"', textTransform: 'uppercase', letterSpacing: '.16em', color: 'var(--text-faint)' }}>{nceTeams.length} Teams</div>
            </div>
            <div className="card" style={{ padding: 0 }}>
              {nceTeams.map((t, i) => {
                const accent = t.us === 'electra' ? 'var(--volt)' : t.us === 'athena' ? 'var(--athena)' : null;
                return (
                  <div key={i} className={`team-row ${accent ? 'us' : ''}`}>
                    <div className="badge" style={accent ? { background: accent, borderColor: accent, color: 'var(--bg)' } : {}}>{i + 1}</div>
                    <div className="info">
                      <div className="nm" style={accent ? { color: accent } : undefined}>{t.name}</div>
                      <div className="gm">{t.div} · {t.city}</div>
                    </div>
                    <div className="time">{t.t}</div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}
      <div style={{ height: 24 }}/>
    </div>
  );
}

// ─── Live / Updates tab ─────────────────────────────────
function CompLive({ comp }) {
  const isUpcomingNear = comp.status === 'upcoming' && D.days(TODAY, D.parse(comp.date)) <= 7;
  if (!isUpcomingNear) {
    return (
      <div className="section" style={{ paddingTop: 0 }}>
        <div className="card" style={{ padding: 16, color: 'var(--text-dim)', fontSize: 13, textAlign: 'center' }}>
          Live day-of updates fire here when the event is in progress.
        </div>
      </div>
    );
  }
  return (
    <>
      <div className="section" style={{ paddingTop: 0 }}>
        <div className="card tint-volt" style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
          <span className="chip live"><span className="pulse"/> Day-Of Feed</span>
          <div style={{ flex: 1, fontSize: 14, color: 'var(--text-dim)' }}>
            Auto-refresh every 60s · {comp.division ? `${comp.division.length} teams in division` : ''}
          </div>
        </div>
      </div>
      <div className="live-list">
        {LIVE_FEED.map((f, i) => (
          <div key={i} className={`live-item ${f.us ? 'us' : ''}`}>
            <div className="t">{f.t}</div>
            <div className="body">{f.body}</div>
          </div>
        ))}
      </div>
    </>
  );
}

// ─── NCE Teams tab (Showcase only) ─────────────────────────
function ShowcaseTeams({ comp }) {
  // Build from schedule rows, excluding arrival (Team Call) and dismissal
  const rawRows = [
    ...(comp.schedule?.day1 || []),
    ...(comp.schedule?.day2 || []),
    ...(Array.isArray(comp.schedule) ? comp.schedule : []),
  ];
  const teams = rawRows.filter(r => {
    const w = r.what.toLowerCase();
    return !w.includes('team call') && !w.includes('dismissal') && !w.includes('arrival');
  });

  if (teams.length === 0) {
    return (
      <div className="section" style={{ paddingTop: 0 }}>
        <div className="card empty-mini">
          NCE team performance order will be posted closer to the event.
        </div>
      </div>
    );
  }

  return (
    <div className="section" style={{ paddingTop: 0 }}>
      <div className="eyebrow" style={{ marginBottom: 10 }}>NCE Elite All Stars · {teams.length} Teams</div>
      <div className="card" style={{ padding: 0 }}>
        {teams.map((t, i) => {
          const isElectra = t.what.toLowerCase().includes('electra') || t.what.includes('⚡');
          const isAthena  = t.what.toLowerCase() === 'athena';
          const isUs      = isElectra || isAthena;
          const accent    = isElectra ? 'var(--volt)' : isAthena ? 'var(--athena)' : undefined;
          const name      = isElectra ? '⚡️ Electra' : isAthena ? '⚔️ Athena' : t.what.replace(/^PERFORMANCE\s*[—–-]\s*/i, '').trim();
          return (
            <div key={i} className={`team-row ${isUs ? 'us' : ''}`}>
              <div className="badge" style={isUs ? { background: accent, borderColor: accent, color: 'var(--bg)' } : {}}>{i + 1}</div>
              <div className="info">
                <div className="nm" style={isUs ? { color: accent } : undefined}>{name}</div>
              </div>
              <div className="time">{t.t}</div>
            </div>
          );
        })}
      </div>
      <div style={{ height: 24 }}/>
    </div>
  );
}

Object.assign(window, { CompDetail });
