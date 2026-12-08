/* results.jsx — Results list + Scoresheet detail */

// ============================================================
// RESULTS LIST SCREEN
// ============================================================
function ResultsScreen({ tweaks, onOpenScoresheet }) {
  // Past comps sorted by date
  const past = getCompetitions(tweaks)
    .filter(c => (c.status === 'past' || c.status === 'live') && !c.isShowcase && c.score != null)
    .sort((a, b) => a.date.localeCompare(b.date)); // oldest → newest

  // Aggregates: comps with confirmed Finals scores, never test events
  const realPast = past.filter(c => !c.isTest &&
    (c.status === 'past' || !!(typeof SCORESHEETS !== 'undefined' && SCORESHEETS[c.id]?.electra?.totals)));

  if (past.length === 0) {
    const next = nextComp(tweaks);
    return (
      <div className="scr">
        <ScreenHeader title="Season Results" sub={`Electra · Athena · ${TEAM.season}`}/>
        <div className="empty-state">
          <div className="empty-icon">
            <Icon.Trophy s={56}/>
          </div>
          <div className="empty-ttl">No results yet</div>
          <div className="empty-sub">
            Scores and placements will appear after the first competition.
          </div>
          {next && (
            <div className="empty-meta">
              First comp: <b style={{ color: 'var(--gold-soft)' }}>{next.name}</b>
              <span style={{ color: 'var(--text-faint)' }}> · {next.daysOut} {next.daysOut === 1 ? 'day' : 'days'} away</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Aggregates (real comps only, test events excluded)
  const avg = realPast.length > 0 ? (realPast.reduce((s, c) => s + c.score, 0) / realPast.length).toFixed(2) : null;
  const wins = realPast.length > 0 ? realPast.filter(c => c.placement === 1).length : null;
  const podium = realPast.length > 0 ? realPast.filter(c => c.placement <= 3).length : null;
  const realPastA = past.filter(c => !c.isTest && c.scoreAthena != null &&
    (c.status === 'past' || !!(typeof SCORESHEETS !== 'undefined' && SCORESHEETS[c.id]?.athena?.totals)));
  const avgA = realPastA.length > 0 ? (realPastA.reduce((s, c) => s + c.scoreAthena, 0) / realPastA.length).toFixed(2) : null;
  const winsA = realPastA.length > 0 ? realPastA.filter(c => c.placementAthena === 1).length : null;
  const podiumA = realPastA.length > 0 ? realPastA.filter(c => c.placementAthena != null && c.placementAthena <= 3).length : null;

  // For the list: newest first
  const pastDesc = [...past].sort((a, b) => b.date.localeCompare(a.date));

  const StatRow = ({ color, emoji, avgVal, winsVal, podiumVal, total }) => (
    <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr 1fr 1fr', gap: 0, padding: '10px 12px', alignItems: 'center' }}>
      <div style={{ fontSize: 28, lineHeight: 1, padding: '0 12px 0 2px', borderRight: '1px solid var(--line)', alignSelf: 'stretch', display: 'flex', alignItems: 'center' }}>{emoji}</div>
      <div className="stat" style={{ background: 'none', border: 'none', borderRight: '1px solid var(--line)', padding: '0 8px 0 12px', borderRadius: 0 }}>
        <div className="l">Avg</div>
        <div className="v" style={{ color }}><b>{avgVal ?? '—'}</b></div>
      </div>
      <div className="stat" style={{ background: 'none', border: 'none', borderRight: '1px solid var(--line)', padding: '0 8px', borderRadius: 0 }}>
        <div className="l">1st</div>
        <div className="v" style={{ color }}><b>{winsVal ?? '—'}</b></div>
      </div>
      <div className="stat" style={{ background: 'none', border: 'none', padding: '0 0 0 8px', borderRadius: 0 }}>
        <div className="l">Podium</div>
        <div className="v" style={{ color }}>
          {podiumVal == null ? <b>—</b> : <><b>{podiumVal}</b><span style={{ fontSize: 14, color: 'var(--text-dim)' }}>/{total}</span></>}
        </div>
      </div>
    </div>
  );

  return (
    <div className="scr">
      <ScreenHeader title="Season Results" sub={`Electra · Athena · ${TEAM.season}`}/>

      {/* season aggregate stats */}
      <div className="section" style={{ paddingTop: 14, paddingBottom: 0 }}>
        <h2 style={{ marginBottom: 8 }}><span className="title">Season Stats</span></h2>
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--line)', borderRadius: 'var(--radius)' }}>
          <StatRow color="var(--volt)"   emoji="⚡️" avgVal={avg}  winsVal={wins}  podiumVal={podium}  total={realPast.length}/>
          <div style={{ height: 1, background: 'var(--line)', margin: '0 12px' }}/>
          <StatRow color="var(--athena)" emoji="⚔️" avgVal={avgA} winsVal={winsA} podiumVal={podiumA} total={realPastA.length}/>
        </div>
      </div>

      {/* trajectory mini chart — left=oldest, right=newest */}
      {realPast.length >= 3 && (
        <div className="section">
          <h2><span className="title">Score Trajectory</span><span className="more">By comp</span></h2>
          <div className="card" style={{ padding: 14 }}>
            <ScoreSpark data={realPast.map(c => ({ x: c.short, y: c.score }))}/>
          </div>
        </div>
      )}

      {/* Unified results — one row per comp, both teams */}
      <div className="section">
        <h2><span className="title">Comps</span><span className="more">{past.filter(c => !c.isTest).length} events</span></h2>
        {pastDesc.map(c => (
          <ResultRow key={c.id} comp={c} onOpen={() => (c.hasScoresheet || !!c.scoreAthena) && onOpenScoresheet(c.id, 'electra')}/>
        ))}
      </div>
      <div style={{ height: 24 }}/>
    </div>
  );
}

function ResultRow({ comp, onOpen }) {
  const d1 = D.parse(comp.date);
  const ePlace = comp.placement;
  const aPlace = comp.placementAthena;
  const hasA = comp.scoreAthena != null;
  const extraStyle = comp.isTest ? { outline: '1.5px dotted rgba(255,255,255,0.15)', outlineOffset: '-1px' } : {};
  const suf = p => p === 1 ? 'st' : p === 2 ? 'nd' : p === 3 ? 'rd' : 'th';

  return (
    <div className="comp-card result-card" onClick={onOpen} style={{ ...extraStyle, gridTemplateColumns: '56px 1fr auto', alignItems: 'center' }}>
      <div className="date-block">
        <div className="mo">{D.mon(d1)}</div>
        <div className="day">{D.dom(d1)}</div>
      </div>
      <div className="info">
        <div className="rr-name">{comp.name}</div>
        <div className="rr-row2">
          <Icon.Pin s={11}/> {comp.city}
          {comp.isTest && <span style={{ color: 'var(--text-faint)', fontStyle: 'italic' }}> · test</span>}
        </div>
        {/* Team scores — horizontal, bottom of card */}
        <div style={{ display: 'flex', gap: 18, marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--line)', alignItems: 'baseline', flexWrap: 'wrap' }}>
          {comp.score != null && (
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 5 }}>
            {ePlace
              ? <span style={{ font: '400 24px/1 Anton', color: 'var(--volt)' }}>⚡️ {ePlace}<sup style={{ fontSize: 13 }}>{suf(ePlace)}</sup></span>
              : <span style={{ fontSize: 14, color: 'var(--text-faint)' }}>⚡️</span>
            }
            <span className="mono" style={{ fontSize: 17, fontWeight: 700, color: 'var(--volt)' }}>{comp.score.toFixed(2)}</span>
          </div>
          )}
          {hasA && (
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 5 }}>
              {aPlace
                ? <span style={{ font: '400 24px/1 Anton', color: 'var(--athena)' }}>⚔️ {aPlace}<sup style={{ fontSize: 13 }}>{suf(aPlace)}</sup></span>
                : <span style={{ fontSize: 14, color: 'var(--text-faint)' }}>⚔️</span>
              }
              <span className="mono" style={{ fontSize: 17, fontWeight: 700, color: 'var(--athena)' }}>{comp.scoreAthena.toFixed(2)}</span>
            </div>
          )}
        </div>
      </div>
      <div className="chev"><Icon.Chev/></div>
    </div>
  );
}

// ============================================================
// SCORE SPARK — tiny trajectory chart
// ============================================================
function ScoreSpark({ data }) {
  const W = 320, H = 96, P = 18;
  const min = Math.floor(Math.min(...data.map(d => d.y)) - 1);
  const max = Math.ceil(Math.max(...data.map(d => d.y)) + 1);
  const x = i => P + (i * (W - 2 * P)) / Math.max(1, data.length - 1);
  const y = v => H - P - ((v - min) / (max - min)) * (H - 2 * P);
  const path = data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${x(i)} ${y(d.y)}`).join(' ');
  const area = `${path} L ${x(data.length - 1)} ${H - P} L ${x(0)} ${H - P} Z`;
  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ display: 'block' }}>
      <defs>
        <linearGradient id="sg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--volt)" stopOpacity="0.55"/>
          <stop offset="100%" stopColor="var(--volt)" stopOpacity="0.0"/>
        </linearGradient>
      </defs>
      {/* grid */}
      {[0, 0.5, 1].map(t => (
        <line key={t} x1={P} x2={W - P} y1={P + t * (H - 2 * P)} y2={P + t * (H - 2 * P)} stroke="rgba(255,255,255,0.06)" strokeDasharray="2 3"/>
      ))}
      <path d={area} fill="url(#sg)"/>
      <path d={path} fill="none" stroke="var(--volt)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      {data.map((d, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(d.y)} r="3.5" fill="var(--bg)" stroke="var(--volt)" strokeWidth="1.6"/>
          <text x={x(i)} y={H - 4} fontSize="10.5" fill="rgba(245,240,227,0.55)" textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" letterSpacing="0.08em">{d.x.toUpperCase()}</text>
          <text x={x(i)} y={y(d.y) - 8} fontSize="11" fill="var(--volt)" textAnchor="middle" fontFamily="JetBrains Mono" fontWeight="700">{d.y.toFixed(1)}</text>
        </g>
      ))}
    </svg>
  );
}

// ============================================================
// SCORESHEET SCREEN — deep dive
// ============================================================
function ScoresheetScreen({ compId, team = 'electra', onBack }) {
  const comp = COMPETITIONS.find(c => c.id === compId);

  // All hooks hoisted above any conditional returns
  const [activeTeam, setActiveTeam] = React.useState(team);
  const [view, setView] = usePersistentState(`ptr-scoresheet-${compId}`, 'leaderboard');

  const s = (typeof SCORESHEETS !== 'undefined' && SCORESHEETS[compId]?.[activeTeam]) || (activeTeam === 'electra' ? SCORESHEET : null);

  const hasElectraData = !!(typeof SCORESHEETS !== 'undefined' && SCORESHEETS[compId]?.electra) || !!(typeof SCORESHEET !== 'undefined' && SCORESHEET) || (comp && !!comp.score);
  const hasAthenaData  = !!(typeof SCORESHEETS !== 'undefined' && SCORESHEETS[compId]?.athena) || (comp && !!comp.scoreAthena);
  const hasAllNce      = !!(comp?.nceResults);
  const showToggle = (hasElectraData && hasAthenaData) || hasAllNce;

  const teamToggle = !showToggle ? null : (
    <div style={{ display: 'flex', margin: '0 var(--pad-x) 12px', background: 'rgba(255,255,255,0.07)', border: '1px solid var(--line)', borderRadius: 12, padding: 3 }}>
      {[
        { id: 'electra', label: '⚡️ Electra', activeBg: 'rgba(255,254,101,0.14)', color: 'var(--volt)',   show: hasElectraData },
        { id: 'athena',  label: '⚔️ Athena',  activeBg: 'rgba(52,115,184,0.18)',  color: 'var(--athena)', show: hasAthenaData },
        { id: 'allnce',  label: 'All NCE',    activeBg: 'rgba(212,164,41,0.18)',   color: 'var(--gold)',   show: hasAllNce },
      ].filter(t => t.show).map(t => (
        <button key={t.id} onClick={() => setActiveTeam(t.id)} style={{
          flex: 1, appearance: 'none', border: 'none', cursor: 'pointer',
          height: 38, borderRadius: 9,
          font: '800 15px/1 "Barlow Condensed"', letterSpacing: '.08em', textTransform: 'uppercase',
          background: activeTeam === t.id ? t.activeBg : 'transparent',
          color: activeTeam === t.id ? t.color : 'var(--text-faint)',
          transition: 'background .15s, color .15s',
          touchAction: 'manipulation',
        }}>{t.label}</button>
      ))}
    </div>
  );

  // Minimal view: comp has basic result data but no detailed scoresheet record
  if (!s && comp) {
    const placement = activeTeam === 'athena' ? comp.placementAthena : comp.placement;
    const score     = activeTeam === 'athena' ? comp.scoreAthena     : comp.score;
    const of        = activeTeam === 'athena' ? comp.ofAthena        : comp.of;
    const allNceTeams = [...(comp.division?.allNce?.day1 || []), ...(comp.division?.allNce?.day2 || [])];
    const electraDiv = comp.division?.label || '';
    const athenaDiv  = allNceTeams.find(t => t.us === 'athena')?.div || '';
    const divLabel   = activeTeam === 'athena' ? athenaDiv : electraDiv;
    const accent    = activeTeam === 'athena' ? 'var(--athena)'      : 'var(--volt)';
    if (activeTeam === 'allnce') return (
      <div className="scr">
        <ScreenHeader title={comp.name + ' · Scoresheet'} sub={[comp.city, D.mon(D.parse(comp.date)) + ' ' + D.dom(D.parse(comp.date))].filter(Boolean).join(' · ')} onBack={onBack}/>
        {teamToggle}
        <AllNceView comp={comp}/>
      </div>
    );
    if (!score) return null;
    const suf = placement === 1 ? 'st' : placement === 2 ? 'nd' : placement === 3 ? 'rd' : 'th';
    return (
      <div className="scr">
        <ScreenHeader
          title={comp.name + ' · Scores'}
          sub={`${comp.city} · ${D.mon(D.parse(comp.date))} ${D.dom(D.parse(comp.date))} · ${divLabel}`}
          onBack={onBack}
        />
        {teamToggle}
        <div style={{ margin: '0 var(--pad-x) 14px' }}>
          <div className="card grunge" style={{ padding: 16, position: 'relative', overflow: 'hidden', background: activeTeam === 'athena' ? 'rgba(52,115,184,0.08)' : undefined }}>
            <div className="chevron-bg"/>
            <div style={{ position: 'relative', zIndex: 2, display: 'grid', gridTemplateColumns: placement ? 'auto 1fr' : '1fr', gap: 14, alignItems: 'center' }}>
              {placement && (
                <div style={{ textAlign: 'center' }}>
                  <div style={{ font: '400 56px/1 Anton', color: accent }}>{placement}<sup style={{ fontSize: 22 }}>{suf}</sup></div>
                  {of && <div className="eyebrow" style={{ marginTop: 4 }}>of {of}</div>}
                </div>
              )}
              <div style={{ borderLeft: placement ? '1px solid var(--line)' : 'none', paddingLeft: placement ? 14 : 0 }}>
                <div className="eyebrow" style={{ color: 'var(--gold-soft)' }}>{comp.endDate && comp.endDate !== comp.date ? 'Day 1 Score' : 'Event Score'}</div>
                <div className="mono" style={{ fontSize: 38, fontWeight: 700, color: 'var(--text)', marginTop: 2, lineHeight: 1 }}>{score.toFixed(2)}</div>
              </div>
            </div>
          </div>
        </div>
        <div style={{ padding: '0 var(--pad-x)', textAlign: 'center', color: 'var(--text-faint)', fontSize: 13 }}>
          Detailed scoresheet coming soon.
        </div>
        <div style={{ height: 24 }}/>
      </div>
    );
  }

  if (!s) return null;
  const isTwoDay = !!s.categories1;
  const hasDay2Data = !!s.totals;
  const hasTwoDay = isTwoDay && hasDay2Data;
  const pendingDay2 = !!s.pendingDay2;
  const activeTotals = (pendingDay2 || !hasDay2Data) ? s.totals1 : s.totals;
  const resolvedComp = comp || COMPETITIONS.find(c => c.id === s.compId);
  const headlineScore = (hasTwoDay && !pendingDay2)
    ? (activeTeam === 'athena' ? resolvedComp.scoreAthena : resolvedComp.score)
    : activeTotals.final;
  const _allNceList = [...(resolvedComp?.division?.allNce?.day1 || []), ...(resolvedComp?.division?.allNce?.day2 || [])];
  const _eDivLabel  = resolvedComp?.division?.label || '';
  const _aDivLabel  = _allNceList.find(t => t.us === 'athena')?.div || '';

  const tabs = [
    { id: 'leaderboard', label: 'Leaderboard' },
    { id: 'breakdown',   label: 'Breakdown' },
    { id: 'compare',     label: 'Compare' },
  ];

  return (
    <div className="scr">
      <ScreenHeader
        title={resolvedComp.name + ' · Scoresheet'}
        sub={[resolvedComp.city, D.mon(D.parse(resolvedComp.date)) + ' ' + D.dom(D.parse(resolvedComp.date)), activeTeam === 'athena' ? _aDivLabel : _eDivLabel].filter(Boolean).join(' · ')}
        onBack={onBack}
      />

      {teamToggle}

      {activeTeam === 'allnce' ? <AllNceView comp={resolvedComp}/> : <>

      {/* big result card */}
      <div style={{ margin: '0 var(--pad-x) 14px' }}>
        <div className="card grunge" style={{ padding: 16, position: 'relative', overflow: 'hidden', background: activeTeam === 'athena' ? 'rgba(52,115,184,0.08)' : undefined }}>
          <div className="chevron-bg"/>
          <div style={{ position: 'relative', zIndex: 2, display: 'grid', gridTemplateColumns: 'auto 1fr', gap: 14, alignItems: 'center' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ font: '400 56px/1 Anton', color: activeTeam === 'athena' ? 'var(--athena)' : 'var(--volt)' }}>{activeTotals.placement}<sup style={{ fontSize: 22 }}>{activeTotals.placement === 1 ? 'st' : activeTotals.placement === 2 ? 'nd' : activeTotals.placement === 3 ? 'rd' : 'th'}</sup></div>
              <div className="eyebrow" style={{ marginTop: 4 }}>of {activeTotals.of}</div>
            </div>
            <div style={{ borderLeft: '1px solid var(--line)', paddingLeft: 14 }}>
              <div className="eyebrow" style={{ color: 'var(--gold-soft)' }}>{(pendingDay2 || (isTwoDay && !hasDay2Data)) ? 'Day 1 Score' : 'Event Score'}</div>
              <div className="mono" style={{ fontSize: 38, fontWeight: 700, color: 'var(--text)', marginTop: 2, lineHeight: 1 }}>{headlineScore.toFixed(2)}</div>
              {isTwoDay && !pendingDay2 && (
                <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>
                  <div>
                    <div style={{ font: '700 11px/1 "Barlow Condensed"', letterSpacing: '.16em', textTransform: 'uppercase', color: 'var(--text-faint)' }}>Day 1</div>
                    <div className="mono" style={{ fontSize: 17, color: 'var(--text-dim)', marginTop: 2 }}>{s.totals1.final.toFixed(2)}</div>
                  </div>
                  <div>
                    <div style={{ font: '700 11px/1 "Barlow Condensed"', letterSpacing: '.16em', textTransform: 'uppercase', color: 'var(--text-faint)' }}>Day 2</div>
                    {hasDay2Data
                      ? <div className="mono" style={{ fontSize: 17, color: 'var(--text-dim)', marginTop: 2 }}>{s.totals.final.toFixed(2)}</div>
                      : <div style={{ fontSize: 12, color: 'var(--text-faint)', fontStyle: 'italic', marginTop: 3 }}>Not yet available</div>
                    }
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="tabs">
        {tabs.map(t => (
          <button key={t.id} className={view === t.id ? 'on' : ''} onClick={() => setView(t.id)} style={{ touchAction: 'manipulation' }}>{t.label}</button>
        ))}
      </div>

      {view === 'breakdown'   && <ScoreBreakdown sheet={s} team={activeTeam}/>}
      {view === 'leaderboard' && <DivisionLeaderboard sheet={s} team={activeTeam} eDivLabel={_eDivLabel} aDivLabel={_aDivLabel}/>}
      {view === 'compare'     && <CompareView sheet={s} team={activeTeam}/>}
      </>}
    </div>
  );
}

// ─── Breakdown tab ──────────────────────────────────────
function ScoreBreakdown({ sheet, team = 'electra' }) {
  const accent = team === 'athena' ? 'var(--athena)' : 'var(--volt)';
  const isTwoDay = !!sheet.categories1;
  const hasDay2Data = !!(sheet.categories && sheet.categories.length > 0);
  const pendingDay2 = !!sheet.pendingDay2;
  const [day, setDay] = React.useState(isTwoDay ? 'day1' : 'day2');
  const showD2Placeholder = isTwoDay && !hasDay2Data && !pendingDay2 && day === 'day2';
  const activeCats = (isTwoDay && day === 'day1') ? sheet.categories1 : (sheet.categories || sheet.categories1);
  const cats = activeCats;
  const dedCards = isTwoDay
    ? (day === 'day1' ? (sheet.deductionCards1 || sheet.deductionCards || []) : (sheet.deductionCards2 || []))
    : (sheet.deductionCards || []);
  const switchDay = (d) => setDay(d);

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 var(--pad-x) 10px' }}>
        <div className="eyebrow">Category Breakdown</div>
        {isTwoDay && !pendingDay2 && (
          <div style={{ display: 'flex', background: 'rgba(255,255,255,0.07)', border: '1px solid var(--line)', borderRadius: 10, padding: 2 }}>
            {['day1', 'day2'].map(d => (
              <button key={d} onClick={() => switchDay(d)} style={{ appearance: 'none', border: 'none', cursor: 'pointer', height: 36, paddingInline: 14, borderRadius: 8, background: day === d ? '#d4a429' : 'transparent', color: day === d ? '#0a0907' : 'rgba(245,240,227,0.40)', font: '800 15px/1 "Barlow Condensed"', letterSpacing: '.12em', textTransform: 'uppercase' }}>
                {d === 'day1' ? 'Day 1' : 'Day 2'}
              </button>
            ))}
          </div>
        )}
      </div>

      {(showD2Placeholder || !cats || cats.length === 0) ? (
        <div style={{ padding: '32px var(--pad-x)', textAlign: 'center', color: 'var(--text-faint)', fontSize: 14, fontStyle: 'italic' }}>
          Scoresheet not yet available
        </div>
      ) : [
        { label: 'Building',        ids: ['stunts', 'pyramid', 'tosses'], sectionQuote: (!isTwoDay || day === 'day1') ? sheet.sectionNotes?.building : null },
        { label: 'Tumbling',        ids: ['st', 'rt', 'jumps'],          sectionQuote: (!isTwoDay || day === 'day1') ? sheet.sectionNotes?.tumbling : null },
        { label: 'Overall Routine', ids: ['rc', 'ft', 'dance', 'show'] },
      ].map((group, gi) => {
        const groupCats = cats.filter(c => group.ids.includes(c.id));
        if (groupCats.length === 0) return null;
        return (
          <div key={group.label} style={{ marginTop: gi > 0 ? 20 : 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px var(--pad-x) 10px' }}>
              <div style={{ width: 3, alignSelf: 'stretch', background: accent, borderRadius: 2, flexShrink: 0 }}/>
              <div style={{ font: '400 24px/1 Anton', letterSpacing: '.02em', textTransform: 'uppercase', color: 'var(--text)' }}>{group.label}</div>
            </div>
            <div className="score-grid">
              {groupCats.map(c => {
                const score = c.d + (c.e || 0) + (c.dod?.score || 0) + (c.max?.score || 0);
                const pct = (score / c.of) * 100;
                const subScores = [
                  { name: 'Difficulty',          score: c.d,         of: c.d_of   },
                  c.e   ? { name: 'Execution',            score: c.e,         of: c.e_of   } : null,
                  c.dod ? { name: 'Degree of Difficulty', score: c.dod.score, of: c.dod.of } : null,
                  c.max ? { name: 'Maximum Difficulty',   score: c.max.score, of: c.max.of } : null,
                ].filter(Boolean);
                const showSubs = subScores.length > 1;
                return (
                  <div key={c.id} className="cat-row">
                    <div>
                      <div className="cat-name">{c.name}</div>
                    </div>
                    <div></div>
                    <div>
                      <div className="cat-score">
                        <span style={{ color: accent }}>{score.toFixed(2)}</span>
                        <span className="cat-of"> /{Number(c.of).toFixed(2)}</span>
                      </div>
                    </div>

                    {/* full-width main bar */}
                    <div style={{ gridColumn: '1 / -1', marginTop: 6, marginBottom: showSubs ? 0 : 8 }}>
                      <div className="cat-bar">
                        <i style={{ width: pct + '%', background: accent }}/>
                      </div>
                    </div>

                    {/* expanded score breakdown */}
                    {(showSubs || !!c.notes) && (
                      <div style={{ gridColumn: '1 / -1', marginTop: 10, paddingTop: 6, borderTop: '1px solid var(--line)' }}>
                        {showSubs && subScores.map((item, i) => {
                          const trackPct = item.of != null ? (item.of / c.of) * 100 : 100;
                          const fillPct  = item.of != null ? (item.score / item.of) * 100 : 100;
                          // Points left on the table → soft red; maxed → plain white
                          const isMaxed  = item.of == null || item.score >= item.of - 0.001;
                          return (
                            <div key={i} style={{ padding: '7px 0' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 5 }}>
                                <div style={{ font: '800 12px/1 "Barlow Condensed"', letterSpacing: '.14em', color: 'var(--text-dim)', textTransform: 'uppercase' }}>{item.name}</div>
                                <div className="mono" style={{ fontSize: 14 }}>
                                  <b style={{ color: isMaxed ? 'var(--text)' : '#ff8484' }}>{item.score.toFixed(2)}</b>
                                  {item.of != null && <span style={{ color: 'var(--text-faint)', fontSize: 12 }}>/{Number(item.of).toFixed(2)}</span>}
                                </div>
                              </div>
                              <div style={{ height: 4, borderRadius: 99 }}>
                                <div style={{ width: trackPct + '%', height: '100%', background: 'rgba(255,255,255,0.06)', borderRadius: 99, overflow: 'hidden', position: 'relative' }}>
                                  <i style={{ position: 'absolute', inset: 0, width: fillPct + '%', background: 'var(--gold)', borderRadius: 99 }}/>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                        {c.notes && (
                          <div style={{ marginTop: showSubs ? 8 : 0, padding: '8px 10px', background: 'rgba(255,255,255,0.03)', borderRadius: 8, fontSize: 13, color: 'var(--text-dim)', borderLeft: '2px solid var(--gold)', whiteSpace: 'pre-line' }}>
                            <span style={{ color: 'var(--gold)', fontSize: 15 }}>”</span>{c.notes}<span style={{ color: 'var(--gold)', fontSize: 15 }}>”</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
              {group.sectionQuote && (
                <div className="cat-row" style={{ cursor: 'default' }}>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <div className="cat-name">{group.label} Creativity</div>
                  </div>
                  <div style={{ gridColumn: '1 / -1', marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--line)' }}>
                    <div style={{ padding: '8px 10px', background: 'rgba(255,255,255,0.03)', borderRadius: 8, fontSize: 13, color: 'var(--text-dim)', borderLeft: '2px solid var(--gold)', whiteSpace: 'pre-line' }}>
                      <span style={{ color: 'var(--gold)', fontSize: 15 }}>"</span>{group.sectionQuote}<span style={{ color: 'var(--gold)', fontSize: 15 }}>"</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })}

      {dedCards.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px var(--pad-x) 10px' }}>
            <div style={{ width: 3, alignSelf: 'stretch', background: '#ff5555', borderRadius: 2, flexShrink: 0 }}/>
            <div style={{ font: '400 24px/1 Anton', letterSpacing: '.02em', textTransform: 'uppercase', color: 'var(--text)' }}>Deductions</div>
          </div>
          <div style={{ padding: '0 var(--pad-x)', display: 'flex', flexDirection: 'column', gap: 8 }}>
            {dedCards.map((ded, i) => {
              const isWarn = ded.type === 'warning';
              const accent = isWarn ? '#ffb040' : '#ff5555';
              return (
                <div key={i} style={{ display: 'flex', gap: 12, padding: 12, background: isWarn ? 'rgba(255,176,64,0.07)' : 'rgba(255,85,85,0.07)', border: `1px solid ${isWarn ? 'rgba(255,176,64,0.22)' : 'rgba(255,85,85,0.22)'}`, borderRadius: 10 }}>
                  <div style={{ width: 46, height: 46, flexShrink: 0, alignSelf: 'flex-start', background: isWarn ? 'rgba(255,176,64,0.15)' : 'rgba(255,85,85,0.15)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {isWarn
                      ? <span style={{ fontSize: 20, lineHeight: 1, color: accent }}>⚠</span>
                      : <span style={{ font: '700 14px/1.1 "JetBrains Mono"', color: accent, textAlign: 'center' }}>−{ded.amount.toFixed(2)}</span>
                    }
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ font: '800 13px/1 "Barlow Condensed"', letterSpacing: '.14em', textTransform: 'uppercase', color: accent, marginBottom: ded.note ? 7 : 0, marginTop: ded.note ? 0 : 16 }}>{ded.name}</div>
                    {ded.note && (
                      <div style={{ padding: '7px 10px', background: 'rgba(255,255,255,0.03)', borderRadius: 7, fontSize: 13, color: 'var(--text-dim)', borderLeft: `2px solid ${accent}`, whiteSpace: 'pre-line' }}>
                        <span style={{ color: accent, fontSize: 15 }}>"</span>{ded.note}<span style={{ color: accent, fontSize: 15 }}>"</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div style={{ height: 24 }}/>

    </>
  );
}

// ─── Division leaderboard tab ──────────────────────────
function DivisionLeaderboard({ sheet, team = 'electra', eDivLabel = '', aDivLabel = '' }) {
  const accent = team === 'athena' ? 'var(--athena)' : 'var(--volt)';
  const divLabel = team === 'athena' ? aDivLabel : eDivLabel;
  const isTwoDay = !!sheet.categories1;
  const hasDay2Data = !!sheet.totals;
  const pendingDay2 = !!sheet.pendingDay2;
  const dashCell = (
    <td style={{ textAlign: 'center', verticalAlign: 'middle' }}>
      <div style={{ color: 'var(--text-faint)', fontFamily: '"JetBrains Mono"', fontSize: 13 }}>—</div>
      <div style={{ height: 12 }}/>
    </td>
  );
  return (
    <div style={{ padding: '0 var(--pad-x) 8px' }}>
      <div className="eyebrow" style={{ marginBottom: 8 }}>{divLabel} · {sheet.leaderboard.length} {sheet.leaderboard.length === 1 ? 'team' : 'teams'}</div>
      <div className="card" style={{ padding: '4px 0' }}>
        <table className="lb" style={{ fontSize: 14 }}>
          <thead>
            <tr>
              <th style={{ paddingLeft: 10 }}>#</th>
              <th>Team</th>
              {isTwoDay && <th style={{ textAlign: 'center' }}>D1</th>}
              {isTwoDay && <th style={{ textAlign: 'center' }}>D2</th>}
              <th className="r" style={{ paddingRight: 10 }}>{isTwoDay ? 'Final' : 'Score'}</th>
            </tr>
          </thead>
          <tbody>
            {sheet.leaderboard.map(t => {
              const d2Score = (isTwoDay && hasDay2Data && !pendingDay2) ? t.score.toFixed(2) : null;
              return (
                <tr key={t.rank} className={t.us ? `us ${team}` : ''}>
                  <td style={{ paddingLeft: 10 }}>
                    <span className={`rank r${t.rank}`}>{t.rank}</span>
                  </td>
                  <td>
                    {(() => {
                      const sep = t.name ? t.name.indexOf(' - ') : -1;
                      const gym = sep > 0 ? t.name.slice(0, sep) : (t.gym || '');
                      const nm  = sep > 0 ? t.name.slice(sep + 3) : (t.name || '');
                      return (<>
                        <div className="tname">{nm}</div>
                        {gym && <div className="tgym">{gym}</div>}
                      </>);
                    })()}
                  </td>
                  {isTwoDay && (
                    <td style={{ textAlign: 'center', verticalAlign: 'middle' }}>
                      <div className="mono" style={{ fontSize: 14, color: t.us ? accent : 'var(--text-dim)' }}>{t.score1.toFixed(2)}</div>
                      <div style={{ height: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {t.deductions1 > 0 && <span className="mono" style={{ fontSize: 11.5, color: '#ff8484' }}>−{t.deductions1.toFixed(2)}</span>}
                      </div>
                    </td>
                  )}
                  {isTwoDay && (!hasDay2Data || pendingDay2 ? dashCell :
                    <td style={{ textAlign: 'center', verticalAlign: 'middle' }}>
                      <div className="mono" style={{ fontSize: 14, color: t.us ? accent : 'var(--text-dim)' }}>{d2Score}</div>
                      <div style={{ height: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {t.deductions > 0 && <span className="mono" style={{ fontSize: 11.5, color: '#ff8484' }}>−{t.deductions.toFixed(2)}</span>}
                      </div>
                    </td>
                  )}
                  {(pendingDay2 && hasDay2Data) ? dashCell :
                    <td className="r" style={{ paddingRight: 10, verticalAlign: 'middle' }}>
                      <div className="score" style={{ color: t.us ? accent : 'var(--text)' }}>{(!hasDay2Data ? t.score1 : isTwoDay ? t.es : t.score).toFixed(2)}</div>
                      {isTwoDay
                        ? <div style={{ height: 12 }}/>
                        : t.deductions > 0 && <div className="mono" style={{ fontSize: 11.5, color: '#ff8484' }}>−{t.deductions.toFixed(2)}</div>
                      }
                    </td>
                  }
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div style={{ height: 24 }}/>
    </div>
  );
}

// ─── Compare view (us vs picked competitor) ───────────
function CompareView({ sheet, team = 'electra' }) {
  const accent = team === 'athena' ? 'var(--athena)' : 'var(--volt)';
  const teamLabel = team === 'athena' ? 'Athena' : 'Electra';
  const us = sheet.leaderboard.find(t => t.us);
  const others = sheet.leaderboard.filter(t => !t.us);
  const isTwoDay = !!sheet.categories1;
  const hasDay2Data = !!sheet.totals;
  const pendingDay2 = !!sheet.pendingDay2;
  const [pickId, setPick] = React.useState(others.length > 0 ? others[0].name : '');
  const [day, setDay] = React.useState(isTwoDay && hasDay2Data ? 'day2' : 'day1');

  if (others.length === 0) {
    return (
      <div style={{ padding: '48px var(--pad-x)', textAlign: 'center', color: 'var(--text-faint)', fontSize: 14, fontStyle: 'italic' }}>
        No other teams competed in this division.
      </div>
    );
  }

  const them = others.find(t => t.name === pickId) || others[0];
  const activeDay = pendingDay2 ? 'day1' : day;
  const showD2Placeholder = isTwoDay && !hasDay2Data && !pendingDay2 && activeDay === 'day2';
  const cats = (isTwoDay && activeDay === 'day1') ? sheet.categories1 : (sheet.categories || sheet.categories1);
  const usScoreForDay   = (!hasDay2Data || (isTwoDay && activeDay === 'day1')) ? us.score1   : us.score;
  const themScoreForDay = (!hasDay2Data || (isTwoDay && activeDay === 'day1')) ? them.score1 : them.score;
  const dayTotals    = (isTwoDay && activeDay === 'day1') ? sheet.totals1 : (sheet.totals || sheet.totals1);
  const theirIsD1   = !hasDay2Data || (isTwoDay && activeDay === 'day1');
  const theirDayDed = (theirIsD1 ? them.deductions1 : them.deductions) ?? 0;
  const theirDayPS  = theirIsD1 ? them.score1 : them.score;
  // RS is the judges' raw total (different scale from PS), so it must come from the feed, never be derived from PS
  const theirDayRS  = theirIsD1 ? them.raw1 : them.raw;
  const _cmp = (a, b) => Math.sign(Math.round(a * 100) - Math.round(b * 100));
  const usColor   = (a, b) => ['#ff8484', 'var(--text-faint)', accent][_cmp(a, b) + 1];
  const themColor = (a, b) => _cmp(a, b) === 0 ? 'var(--text-faint)' : 'var(--text)';

  return (
    <>
      <div style={{ padding: '0 var(--pad-x) 10px' }}>
        <div className="eyebrow" style={{ marginBottom: 8 }}>Compare vs</div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {others.map(t => {
            const _sep = t.name ? t.name.indexOf(' - ') : -1;
            const _short = _sep > 0 ? t.name.slice(_sep + 3) : t.name;
            return (
              <button key={t.name} onClick={() => setPick(t.name)} className="chip" style={{
                cursor: 'pointer', appearance: 'none',
                padding: '13px 18px',
                font: '800 14px/1 "Barlow Condensed"',
                background: pickId === t.name ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.06)',
                color: pickId === t.name ? 'var(--text)' : 'var(--text-dim)',
                borderColor: pickId === t.name ? 'rgba(255,255,255,0.35)' : 'var(--line)',
              }}>{_short}</button>
            );
          })}
        </div>
      </div>

      <div className="cmp-grid">
        <div className="cmp us" style={team === 'athena' ? { borderColor: 'rgba(52,115,184,0.4)', background: 'linear-gradient(160deg, rgba(52,115,184,0.07), #1c180f)' } : {}}>
          <div className="label">{(pendingDay2 || !hasDay2Data) ? 'Day 1 ' : ''}Rank #{us.rank}</div>
          <div className="nm">{teamLabel}</div>
          <div className="sc mono" style={{ color: accent }}>{(!hasDay2Data ? us.score1 : isTwoDay ? us.es : us.score).toFixed(2)}</div>
        </div>
        <div className="cmp">
          <div className="label">{(pendingDay2 || !hasDay2Data) ? 'Day 1 ' : ''}Rank #{them.rank}</div>
          <div className="nm">{(them.name || '').split(' - ').pop()}</div>
          <div className="sc mono" style={{ color: 'var(--text-dim)' }}>{(!hasDay2Data ? them.score1 : isTwoDay ? them.es : them.score).toFixed(2)}</div>
        </div>
      </div>

      {/* per-category bar compare */}
      <div className="section" style={{ paddingTop: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <div style={{ font: '800 20px/1 "Barlow Condensed"', letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--text)' }}>
            By Category
            <span style={{ font: '700 12px/1 "Barlow Condensed"', letterSpacing: '.2em', textTransform: 'uppercase', color: 'var(--text-dim)', marginLeft: 8 }}>vs {(() => { const s = them.name?.indexOf(' - '); return s > 0 ? them.name.slice(s + 3) : them.name; })()}</span>
          </div>
          {isTwoDay && !pendingDay2 && (
            <div style={{ display: 'flex', background: 'rgba(255,255,255,0.07)', border: '1px solid var(--line)', borderRadius: 10, padding: 2, flexShrink: 0 }}>
              {['day1', 'day2'].map(d => (
                <button key={d} onClick={() => setDay(d)} style={{ appearance: 'none', border: 'none', cursor: 'pointer', height: 40, paddingInline: 18, borderRadius: 8, background: activeDay === d ? '#d4a429' : 'transparent', color: activeDay === d ? '#0a0907' : 'rgba(245,240,227,0.40)', font: '800 15px/1 "Barlow Condensed"', letterSpacing: '.12em', textTransform: 'uppercase' }}>
                  {d === 'day1' ? 'D1' : 'D2'}
                </button>
              ))}
            </div>
          )}
        </div>
        {/* Day summary row */}
        {!showD2Placeholder && <div style={{ padding: '10px 12px', background: 'var(--bg-card)', border: '1px solid var(--line)', borderRadius: 10, marginBottom: 2 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1px 1fr', gap: 0 }}>
            {/* Electra side */}
            <div style={{ paddingRight: 12 }}>
              <div style={{ font: '700 12px/1 "Barlow Condensed"', letterSpacing: '.1em', textTransform: 'uppercase', color: accent, marginBottom: 7 }}>{teamLabel}</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 4 }}>
                {[['RS', dayTotals.raw.toFixed(2)], ['DED', dayTotals.deductions === 0 ? '0' : '−' + dayTotals.deductions.toFixed(2)], ['PS', dayTotals.final.toFixed(2)]].map(([lbl, val]) => (
                  <div key={lbl}>
                    <div style={{ font: '700 10px/1 "Barlow Condensed"', letterSpacing: '.14em', textTransform: 'uppercase', color: accent, opacity: 0.6 }}>{lbl}</div>
                    <div className="mono" style={{ fontSize: 15, fontWeight: 700, color: accent, marginTop: 2 }}>{val}</div>
                  </div>
                ))}
              </div>
            </div>
            {/* Divider */}
            <div style={{ background: 'var(--line)', margin: '0 0' }}/>
            {/* Competitor side */}
            <div style={{ paddingLeft: 12 }}>
              <div style={{ font: '700 12px/1 "Barlow Condensed"', letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--text-dim)', marginBottom: 7 }}>{(them.name || '').split(' - ').pop()}</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 4 }}>
                {[['RS', theirDayRS != null ? theirDayRS.toFixed(2) : '—'], ['DED', theirDayDed === 0 ? '0' : '−' + theirDayDed.toFixed(2)], ['PS', theirDayPS.toFixed(2)]].map(([lbl, val]) => (
                  <div key={lbl}>
                    <div style={{ font: '700 10px/1 "Barlow Condensed"', letterSpacing: '.14em', textTransform: 'uppercase', color: 'var(--text-dim)', opacity: 0.6 }}>{lbl}</div>
                    <div className="mono" style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-dim)', marginTop: 2 }}>{val}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>}

        {showD2Placeholder ? (
          <div style={{ padding: '32px 0', textAlign: 'center', color: 'var(--text-faint)', fontSize: 14, fontStyle: 'italic' }}>
            Day 2 scores not yet available.
          </div>
        ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 9, marginTop: 9 }}>
          {cats.map(c => {
            const ours = c.d + (c.e || 0) + (c.dod?.score || 0) + (c.max?.score || 0);
            const theirCat = ((isTwoDay && activeDay === 'day1') ? them.cats1 : them.cats2)?.find(x => x.id === c.id);
            const factor = themScoreForDay / usScoreForDay;
            const theirs = theirCat
              ? theirCat.d + (theirCat.e || 0) + (theirCat.dod?.score || 0) + (theirCat.max?.score || 0)
              : Math.min(c.of, ours * factor * (0.94 + (c.id.charCodeAt(0) % 12) / 100));
            const oursPct  = (ours   / c.of) * 100;
            const theirPct = (theirs / c.of) * 100;
            const better = ours >= theirs;
            const theirSub = (isTwoDay && activeDay === 'day1') ? them.catSub1?.[c.id] : them.catSub?.[c.id];
            const theirDod = theirCat ? (theirCat.dod?.score || 0) : theirSub?.dod != null ? theirSub.dod : (c.dod ? theirs * (c.dod.score / ours) : 0);
            const theirMax = theirCat ? (theirCat.max?.score || 0) : theirSub?.max != null ? theirSub.max : (c.max ? theirs * (c.max.score / ours) : 0);
            const theirDe  = Math.max(0, theirs - theirDod - theirMax);
            const deRatio  = c.d / (c.d + (c.e || 0));
            const theirD   = theirCat ? theirCat.d : theirDe * deRatio;
            const theirE   = theirCat ? (theirCat.e || 0) : c.e ? theirDe * (1 - deRatio) : 0;
            const subs = [
              { k: 'D', us: c.d, them: theirD },
              c.e   && { k: 'E',   us: c.e,         them: theirE },
              c.dod && { k: 'DOD', us: c.dod.score, them: theirDod },
              c.max && { k: 'MAX', us: c.max.score, them: theirMax },
            ].filter(Boolean);
            return (
              <div key={c.id} style={{ padding: '10px 12px', background: 'var(--bg-card)', border: '1px solid var(--line)', borderRadius: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <div style={{ font: '700 14px/1 "Barlow Condensed"', textTransform: 'uppercase', letterSpacing: '.04em' }}>{c.name}</div>
                  <div className="mono" style={{ fontSize: 13, color: ours === theirs ? 'var(--text)' : (better ? accent : '#ff8484') }}>
                    {better ? '+' : ''}{(ours - theirs).toFixed(2)}
                  </div>
                </div>
                {/* Electra bar — single solid */}
                <div style={{ display: 'grid', gridTemplateColumns: '36px 1fr 36px', gap: 6, alignItems: 'center', marginTop: 6 }}>
                  <div className="mono" style={{ fontSize: 13, color: accent, fontWeight: 700 }}>{ours.toFixed(2)}</div>
                  <div style={{ height: 5, background: 'rgba(255,255,255,0.06)', borderRadius: 99, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: oursPct + '%', background: accent, borderRadius: 99 }}/>
                  </div>
                  <div className="mono" style={{ fontSize: 12.5, color: 'var(--text-faint)', textAlign: 'right' }}>/{c.of}</div>
                </div>
                {/* Electra legend */}
                {(c.e || c.dod) && (
                  <div style={{ display: 'flex', gap: 8, marginTop: 3, paddingLeft: 42, alignItems: 'center' }}>
                    {subs.map(sub => (
                      <span key={sub.k} style={{ font: '700 11px/1 "Barlow Condensed"', letterSpacing: '.1em', textTransform: 'uppercase', color: usColor(sub.us, sub.them) }}>
                        {sub.k} <b style={{ fontFamily: '"JetBrains Mono"', fontSize: 11.5, fontWeight: 700 }}>{sub.us.toFixed(2)}</b>
                      </span>
                    ))}
                  </div>
                )}
                {/* Competitor bar — single solid */}
                <div style={{ display: 'grid', gridTemplateColumns: '36px 1fr 36px', gap: 6, alignItems: 'center', marginTop: 4 }}>
                  <div className="mono" style={{ fontSize: 13, color: 'var(--text-dim)', fontWeight: 700 }}>{theirs.toFixed(2)}</div>
                  <div style={{ height: 5, background: 'rgba(255,255,255,0.06)', borderRadius: 99, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: theirPct + '%', background: 'rgba(255,255,255,0.28)', borderRadius: 99 }}/>
                  </div>
                  <div className="mono" style={{ fontSize: 12.5, color: 'var(--text-faint)', textAlign: 'right' }}>/{c.of}</div>
                </div>
                {/* Competitor legend */}
                {(c.e || c.dod) && (
                  <div style={{ display: 'flex', gap: 8, marginTop: 3, paddingLeft: 42, alignItems: 'center' }}>
                    {subs.map(sub => (
                      <span key={sub.k} style={{ font: '700 11px/1 "Barlow Condensed"', letterSpacing: '.1em', textTransform: 'uppercase', color: themColor(sub.us, sub.them) }}>
                        {sub.k} <b style={{ fontFamily: '"JetBrains Mono"', fontSize: 11.5, fontWeight: 700 }}>{sub.them.toFixed(2)}</b>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        )}
      </div>
      <div style={{ height: 24 }}/>
    </>
  );
}

// ─── All NCE tab ────────────────────────────────────────
function AllNceView({ comp }) {
  const rows = comp?.nceResults;
  if (!rows || rows.length === 0) {
    return (
      <div style={{ padding: '32px var(--pad-x)', textAlign: 'center', color: 'var(--text-faint)', fontSize: 14, fontStyle: 'italic' }}>
        No All NCE data yet.
      </div>
    );
  }

  const _city     = (gym) => gym?.includes('San Ramon') ? 'San Ramon' : gym?.includes('Sacramento') ? 'Sacramento' : 'San Jose';
  const _cleanDiv = (div) => div ? div.replace(/\s+Finals$/i,'').replace(/\s+-\s+Restrictions$/i,'').replace(/\s+-\s+D2$/i,'').trim() : '';

  const isTwoDay = !!(comp.endDate && comp.endDate !== comp.date);

  const sorted = [...rows].sort((a, b) => {
    const aScore = a.es ?? a.ps1 ?? null;
    const bScore = b.es ?? b.ps1 ?? null;
    if (aScore != null && bScore != null) return bScore - aScore;
    if (aScore != null) return -1;
    if (bScore != null) return 1;
    return 0;
  });

  const dash = (
    <td style={{ textAlign: 'center', verticalAlign: 'middle' }}>
      <div style={{ color: 'var(--text-faint)', fontFamily: '"JetBrains Mono"', fontSize: 13 }}>—</div>
      <div style={{ height: 12 }}/>
    </td>
  );

  // ── Hero: where Electra + Athena rank among San Jose and all NCE teams ──
  // Final mode once any two-day team has a Day 2 score; before that, rank by Day 1.
  const finalMode = rows.some(r => r.ps1 != null && r.ps2 != null);
  const _rankScore = (r) => finalMode ? (r.es ?? r.ps2 ?? r.ps1 ?? null) : (r.ps1 ?? r.es ?? r.ps2 ?? null);
  const _scored = rows.filter(r => _rankScore(r) != null);
  const _sjScored = _scored.filter(r => _city(r.gym) === 'San Jose');
  const _rankIn = (pool, team) => {
    const me = pool.find(r => r.team === team);
    if (!me) return null;
    const s = _rankScore(me);
    return { rank: 1 + pool.filter(r => _rankScore(r) > s + 0.00001).length, of: pool.length };
  };
  const _suf = p => (p % 100 >= 11 && p % 100 <= 13) ? 'th' : p % 10 === 1 ? 'st' : p % 10 === 2 ? 'nd' : p % 10 === 3 ? 'rd' : 'th';
  const _dayTag = finalMode ? '' : ' · Day 1';
  const heroTeams = [
    { team: 'Electra', emoji: '⚡️', color: 'var(--volt)' },
    { team: 'Athena',  emoji: '⚔️', color: 'var(--athena)' },
  ];
  // Fixed sizes so the card lands at 125px: 2 rows × (8+30+4+11+8) + 1 divider + 2 border
  const RankCell = ({ r, label, color }) => (
    <div style={{ borderLeft: '1px solid var(--line)', paddingLeft: 12, minWidth: 0 }}>
      <div style={{ height: 30, display: 'flex', alignItems: 'baseline', whiteSpace: 'nowrap' }}>
        {r ? <>
          <span style={{ font: '400 30px/30px Anton', color }}>{r.rank}</span>
          <span style={{ font: '400 13px/13px Anton', color, alignSelf: 'flex-start', marginTop: 2 }}>{_suf(r.rank)}</span>
          <span className="mono" style={{ fontSize: 12, lineHeight: 1, color: 'var(--text-dim)', marginLeft: 5 }}>of {r.of}</span>
        </> : <span style={{ font: '400 30px/30px Anton', color: 'var(--text-faint)' }}>—</span>}
      </div>
      <div style={{ font: '700 11px/11px "Barlow Condensed"', letterSpacing: '.16em', textTransform: 'uppercase', color: 'var(--text-faint)', marginTop: 4, whiteSpace: 'nowrap' }}>{label}{_dayTag}</div>
    </div>
  );

  return (
    <div style={{ padding: '0 var(--pad-x) 24px' }}>
      <div className="card" style={{ padding: 0, marginBottom: 14, overflow: 'hidden' }}>
        {heroTeams.map((t, i) => (
          <React.Fragment key={t.team}>
            {i > 0 && <div style={{ height: 1, background: 'var(--line)', margin: '0 14px' }}/>}
            <div style={{ display: 'grid', gridTemplateColumns: '96px 1fr 1fr', alignItems: 'center', padding: '8px 14px' }}>
              <div style={{ font: '800 14px/1 "Barlow Condensed"', letterSpacing: '.1em', textTransform: 'uppercase', color: t.color, whiteSpace: 'nowrap' }}>{t.emoji} {t.team}</div>
              <RankCell r={_rankIn(_sjScored, t.team)} label="San Jose" color={t.color}/>
              <RankCell r={_rankIn(_scored, t.team)}   label="All NCE"  color={t.color}/>
            </div>
          </React.Fragment>
        ))}
      </div>
      <div className="eyebrow" style={{ marginBottom: 8 }}>{rows.length} teams · NorCal Elite</div>
      <div className="card" style={{ padding: '4px 0' }}>
        <table className="lb" style={{ fontSize: 14 }}>
          <thead>
            <tr>
              <th style={{ paddingLeft: 10 }}>#</th>
              <th>Team</th>
              {isTwoDay && <th style={{ textAlign: 'center' }}>D1</th>}
              {isTwoDay && <th style={{ textAlign: 'center' }}>D2</th>}
              <th className="r" style={{ paddingRight: 10 }}>{isTwoDay ? 'Final' : 'Score'}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((row, i) => {
              const isElectra   = row.team === 'Electra';
              const isAthena    = row.team === 'Athena';
              const rowClass    = isElectra ? 'us electra' : isAthena ? 'us athena' : '';
              const accent      = isElectra ? 'var(--volt)' : isAthena ? 'var(--athena)' : 'var(--text-dim)';
              const scoreAccent = isElectra ? 'var(--volt)' : isAthena ? 'var(--athena)' : 'var(--text)';
              const d1Val    = row.ps1 ?? null;
              const d2Val    = row.ps2 ?? null;
              const finalVal = row.es ?? null;
              return (
                <tr key={i} className={rowClass}>
                  <td style={{ paddingLeft: 10 }}>
                    <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center' }}>
                      <span className={`rank r${row.rank}`}>{row.rank ?? '—'}</span>
                      {row.rank != null && row.of != null && (
                        <span className="mono" style={{ fontSize: 10, lineHeight: 1, marginTop: 3, color: 'var(--text-faint)', whiteSpace: 'nowrap' }}>of {row.of}</span>
                      )}
                    </div>
                  </td>
                  <td>
                    <div className="tname">{row.team}</div>
                    <div className="tgym">{_cleanDiv(row.div)} · {_city(row.gym)}</div>
                  </td>
                  {isTwoDay && (d1Val != null
                    ? <td style={{ textAlign: 'center', verticalAlign: 'middle' }}>
                        <div className="mono" style={{ fontSize: 14, color: accent }}>{d1Val.toFixed(2)}</div>
                        <div style={{ height: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          {row.ded1 > 0 && <span className="mono" style={{ fontSize: 11.5, color: '#ff8484' }}>−{row.ded1.toFixed(2)}</span>}
                        </div>
                      </td>
                    : dash
                  )}
                  {isTwoDay && (d2Val != null
                    ? <td style={{ textAlign: 'center', verticalAlign: 'middle' }}>
                        <div className="mono" style={{ fontSize: 14, color: accent }}>{d2Val.toFixed(2)}</div>
                        <div style={{ height: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          {row.ded2 > 0 && <span className="mono" style={{ fontSize: 11.5, color: '#ff8484' }}>−{row.ded2.toFixed(2)}</span>}
                        </div>
                      </td>
                    : dash
                  )}
                  {isTwoDay && (finalVal != null
                    ? <td className="r" style={{ paddingRight: 10, verticalAlign: 'middle' }}>
                        <div className="score" style={{ color: scoreAccent }}>{finalVal.toFixed(2)}</div>
                        <div style={{ height: 12 }}/>
                      </td>
                    : dash
                  )}
                  {!isTwoDay && (finalVal != null
                    ? <td className="r" style={{ paddingRight: 10, verticalAlign: 'middle' }}>
                        <div className="score" style={{ color: scoreAccent }}>{finalVal.toFixed(2)}</div>
                        {row.ded2 > 0 && <div className="mono" style={{ fontSize: 11.5, color: '#ff8484' }}>−{row.ded2.toFixed(2)}</div>}
                      </td>
                    : dash
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

Object.assign(window, { ResultsScreen, ScoresheetScreen, ResultRow });
