import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { cards, deal, factions, loadRun, missions, newRun, projected, resolve, roles, squadStats, tactics } from './game.js'
import './style.css'

const portrait = new URL('./portraits.webp', import.meta.url).href
const statNames = ['RES', 'MOB', 'ING']

function Character({ id, active, onClick }) {
  const card = cards[id]
  const faction = factions[card.faction]
  const [tilt, setTilt] = useState({ x: 0, y: 0 })
  return <button type="button" className={'character ' + (active ? 'picked' : '')}
    aria-pressed={active} onClick={onClick}
    onPointerMove={event => {
      if (event.pointerType !== 'mouse') return
      const rect = event.currentTarget.getBoundingClientRect()
      setTilt({ x: (event.clientX - rect.left) / rect.width - .5, y: (event.clientY - rect.top) / rect.height - .5 })
    }}
    onPointerLeave={() => setTilt({ x: 0, y: 0 })}
    style={{ '--accent': faction.color, '--rx': tilt.y * -12 + 'deg', '--ry': tilt.x * 12 + 'deg', '--portrait': 'url(' + portrait + ')', '--position': card.portrait * 20 + '%' }}>
    <div className="face"></div><div className="shine"></div>
    <div className="card-top"><strong>{card.rating}</strong><span>{faction.mark}</span></div>
    <div className="card-info"><small>{faction.name}</small><b>{card.name}</b>
      <div className="attributes">{card.stats.map((value, i) => <span key={i}>{statNames[i]} <strong>{value}</strong></span>)}</div>
    </div>
  </button>
}

function Squad({ run, change }) {
  const { chemistry, counts } = squadStats(run.squad)
  const selecting = run.phase === 'camp' && run.swap === null
  return <aside className="squad">
    <div className="side-head"><h2>Your squad</h2><span>{run.squad.filter(id => id !== null).length}/5</span></div>
    <div className="slots">{roles.map((role, i) => {
      const card = cards[run.squad[i]]
      const style = card ? { '--accent': factions[card.faction].color } : undefined
      const content = <><span className="slot-icon">{card ? factions[card.faction].mark : ['✧', '⬡', '↗', '⚙', '+'][i]}</span><span><small>{role}</small><strong>{card?.name || 'Open slot'}</strong></span>{card && <b>{card.rating}</b>}</>
      return selecting ? <button key={role} className="slot clickable" style={style} onClick={() => change(i)}>{content}</button> :
        <div key={role} className={'slot ' + (!card && run.squad.indexOf(null) === i ? 'current' : '')} style={style}>{content}</div>
    })}</div>
    <div className="chem"><div><h3>Faction chemistry</h3><b>+{chemistry}</b></div>
      <p>Each extra member from the same faction adds +3 to every tactic.</p>
      <div className="factions">{factions.map((faction, i) => <span key={faction.name} style={{color: faction.color}}><span aria-hidden="true">{faction.mark} </span>{faction.short} {counts[i]}</span>)}</div>
    </div>
  </aside>
}

function App() {
  const [run, setRun] = useState(loadRun)
  const [pick, setPick] = useState(null)
  const [reset, setReset] = useState(false)
  const stage = run.squad.indexOf(null)
  const role = run.phase === 'camp' ? run.swap : stage
  const mission = missions[run.mission]
  useEffect(() => { try { localStorage.setItem('bastion-draft-v1', JSON.stringify(run)) } catch {} }, [run])
  const update = value => { setPick(null); setRun(value) }
  function lock() {
    if (pick === null || !run.offers.includes(pick)) return
    const squad = run.squad.map((id, i) => i === role ? pick : id)
    if (run.phase === 'camp') update({ ...run, squad, phase: 'mission', offers: [], swap: null, energy: Math.min(100, run.energy + 8) })
    else if (stage === roles.length - 1) update({ ...run, squad, offers: [], phase: 'mission' })
    else update({ ...run, squad, offers: deal(stage + 1) })
  }
  const stars = run.history.reduce((sum, entry) => sum + entry.stars, 0)
  return <div className="shell">
    <header><a className="brand" href={import.meta.env.BASE_URL}><span>◈</span> BASTION <b>DRAFT</b></a><div className="head-actions"><span className="energy">⬡ Energy <b>{run.energy}%</b></span><button className="quiet" onClick={() => setReset(true)}>New draft</button></div></header>
    <main>
      <div className="intro"><div className="eyebrow"><span></span> OUTER RING EXPEDITION</div><h1>Build your <em>bastion.</em></h1><p>Draft five specialists. Lead them through three rescue missions beyond the walls.</p></div>
      <div className="layout">
        <section className="board" aria-label="Expedition">
          <nav aria-label="Expedition progress"><span className={run.phase === 'draft' ? 'on' : ''}>01 Draft</span><span className={['mission', 'report', 'camp'].includes(run.phase) ? 'on' : ''}>02 Expeditions</span><span className={run.phase === 'done' ? 'on' : ''}>03 Debrief</span></nav>
          {((run.phase === 'draft') || (run.phase === 'camp' && role !== null)) && <>
            <div className="section-head"><div><div className="eyebrow">{run.phase === 'draft' ? 'PICK ' + (stage + 1) + ' OF 5' : 'FIELD SUBSTITUTION'}</div><h2>Choose your {roles[role].toLowerCase()}.</h2></div>
              {run.phase === 'draft' && <button className="quiet" disabled={!run.rerolls} onClick={() => {
                const unseen = cards.find(card => card.role === role && !run.offers.includes(card.id))
                const replaced = pick ?? run.offers.at(-1)
                update({ ...run, rerolls: run.rerolls - 1, offers: run.offers.map(id => id === replaced ? unseen.id : id) })
              }}>↻ Reroll {run.rerolls}/2</button>}
            </div>
            <div className="cards">{run.offers.map(id => <Character key={id} id={id} active={pick === id} onClick={() => setPick(id)} />)}</div>
            <div className="board-foot"><span>{pick === null ? 'Select a card to inspect your choice.' : cards[pick].name + ' selected'}</span><button className="primary" disabled={pick === null} onClick={lock}>{run.phase === 'camp' ? 'Confirm substitution' : 'Lock pick'} →</button></div>
            {run.phase === 'camp' && <button className="quiet camp-back" onClick={() => update({ ...run, offers: [], swap: null })}>← Back to camp</button>}
          </>}
          {run.phase === 'mission' && <div className="story"><div className="eyebrow">MISSION {run.mission + 1} OF 3</div><h2>{mission.title}</h2><p>{mission.text}</p>
            <div className="plans">{mission.plan.map((plan, i) => {
              const score = projected(run, i)
              return <button key={plan} onClick={() => update(resolve(run, i))}><span className="plan-icon">{tactics[i].icon}</span><span><b>{plan}</b><small>{tactics[i].stat} · Target {mission.difficulty[i]}</small></span><strong className={score >= mission.difficulty[i] ? 'good' : ''}>{score}</strong></button>
            })}</div><p className="tip">Tactic score includes faction chemistry and an energy penalty. A margin of 5 earns three stars.</p></div>}
          {run.phase === 'report' && <div className="story" aria-live="polite"><div className="eyebrow">FIELD REPORT · {mission.title}</div>
            <div className="stars">{'★'.repeat(run.history.at(-1).stars)}{'☆'.repeat(3 - run.history.at(-1).stars)}</div>
            <h2>{['Convoy turned back.', 'Partial rescue.', 'Rescue complete.', 'Flawless rescue!'][run.history.at(-1).stars]}</h2>
            <p>{mission.plan[run.history.at(-1).tactic]} scored {run.history.at(-1).score} against a target of {run.history.at(-1).difficulty}. The squad has {run.energy}% energy left.</p>
            <button className="primary" onClick={() => update({ ...run, phase: run.mission === missions.length - 1 ? 'done' : 'camp', mission: Math.min(run.mission + 1, missions.length - 1) })}>{run.mission === missions.length - 1 ? 'View debrief' : 'Return to camp'} →</button></div>}
          {run.phase === 'camp' && role === null && <div className="story"><div className="eyebrow">BETWEEN MISSIONS</div><h2>Camp at the wall.</h2><p>Rest to recover 32 energy, or select a squad member for a substitution and recover 8 energy.</p>
            <button className="primary" onClick={() => update({ ...run, phase: 'mission', energy: Math.min(100, run.energy + 32) })}>Rest and continue →</button></div>}
          {run.phase === 'done' && <div className="story"><div className="eyebrow">EXPEDITION DEBRIEF</div><h2>{stars >= 8 ? 'Guardians of the ring.' : 'Back inside the walls.'}</h2>
            <p>Your squad earned {stars}/9 stars across three missions.</p><div className="results">{run.history.map((entry, i) => <div key={i}>{missions[i].title}<b>{entry.stars}/3 ★</b></div>)}</div>
            <button className="primary" onClick={() => update(newRun())}>Draft a new squad →</button></div>}
        </section>
        <Squad run={run} change={i => update({ ...run, swap: i, offers: deal(i, [run.squad[i]]).slice(0, 3) })}/>
      </div>
    </main>
    {reset && <div className="overlay"><section className="reset" role="dialog" aria-modal="true" aria-label="Start a new draft"><h2>Start a new draft?</h2><p>Your current expedition will be replaced.</p><div><button className="quiet" autoFocus onClick={() => setReset(false)}>Keep playing</button><button className="primary" onClick={() => { update(newRun()); setReset(false) }}>Start again</button></div></section></div>}
  </div>
}
createRoot(document.getElementById('root')).render(<App />)
