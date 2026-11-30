export const roles = ['Captain', 'Vanguard', 'Scout', 'Engineer', 'Medic']
export const factions = [
  { name: 'Ember Guard', short: 'Ember', mark: '◆', color: '#ffc08d' },
  { name: 'Sky Cartographers', short: 'Sky', mark: '✦', color: '#a8dce4' },
  { name: 'Lantern Guild', short: 'Lantern', mark: '◈', color: '#e5b6ef' },
]
const names = [
  ['Iona Vale', 'Silas Rook', 'Mara Flint', 'Ren Vesper', 'Nera Coil', 'Oren Pike'],
  ['Vera Ash', 'Kellan Barr', 'Sable Kerr', 'Taro Flume', 'Juno Ridge', 'Nico Holt'],
  ['Astrid Wren', 'Dax Sable', 'Kira North', 'Kai Brume', 'Edda Loam', 'Felix Rain'],
  ['Lyra Moss', 'Bram Silt', 'Ada Vane', 'Jin Farrow', 'Sera Glass', 'Otto Cinder'],
  ['Faye Ashford', 'Noah Crest', 'Esme Quarry', 'Emil Rowan', 'Mina Slate', 'Sol Marr'],
]
const patterns = [
  [90, 77, 83], [88, 86, 65], [70, 94, 73],
  [71, 89, 87], [78, 74, 96], [93, 67, 81],
]
const focus = [0, 0, 1, 2, 2]
export const cards = names.flatMap((group, role) => group.map((name, portrait) => {
  const stats = patterns[(portrait + role * 2) % patterns.length].map((value, stat) =>
    Math.min(99, value + (stat === focus[role] ? 5 : 0) + (role + portrait) % 3))
  return { id: role * 6 + portrait, name, role, portrait, faction: (portrait + role) % 3, stats, rating: Math.round(stats.reduce((a, b) => a + b) / 3) }
}))

export const tactics = [
  { name: 'Hold the line', stat: 'Resolve', icon: '⬡' },
  { name: 'Take the high road', stat: 'Mobility', icon: '↗' },
  { name: 'Use the machinery', stat: 'Ingenuity', icon: '⚙' },
]
export const missions = [
  { title: 'The Last Tram', text: 'A crystal squall has cut the outer ring off. Bring the stranded tram passengers home.', difficulty: [77, 80, 84], plan: ['Shield the platform', 'Cross the roof cables', 'Restart the tram'] },
  { title: 'A Light in the Rift', text: 'The flood beacon has gone dark. Restore its signal before the fog reaches the harbor.', difficulty: [85, 83, 80], plan: ['Brace the floodgates', 'Climb the signal tower', 'Reroute the beacon'] },
  { title: 'The Moving Gate', text: 'A colossal crystal formation is drifting toward the city. Guide the last convoy through the gates.', difficulty: [87, 86, 87], plan: ['Anchor the gate', 'Guide the convoy over the ridge', 'Redirect the crystal current'] },
]

export function newRun() {
  return { squad: roles.map(() => null), offers: deal(0), rerolls: 2, phase: 'draft', mission: 0, energy: 100, history: [], swap: null }
}
export function deal(role, excluded = []) {
  const options = cards.filter(card => card.role === role && !excluded.includes(card.id)).map(card => card.id)
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[options[i], options[j]] = [options[j], options[i]]
  }
  return options.slice(0, 5)
}
export function squadStats(squad) {
  const members = squad.filter(id => id !== null).map(id => cards[id])
  const counts = factions.map((_, faction) => members.filter(card => card.faction === faction).length)
  const chemistry = counts.reduce((bonus, count) => bonus + Math.max(0, count - 1) * 3, 0)
  const stats = tactics.map((_, i) => members.length ? Math.round(members.reduce((sum, card) => sum + card.stats[i], 0) / members.length) : 0)
  return { chemistry, stats, counts }
}
export function projected(run, tactic) {
  const { chemistry, stats } = squadStats(run.squad)
  return stats[tactic] + chemistry - Math.floor((100 - run.energy) / 7)
}
export function resolve(run, tactic) {
  const score = projected(run, tactic)
  const difficulty = missions[run.mission].difficulty[tactic]
  const margin = score - difficulty
  const stars = margin >= 5 ? 3 : margin >= 0 ? 2 : margin >= -5 ? 1 : 0
  return { ...run, phase: 'report', energy: Math.max(0, run.energy - (stars >= 2 ? 19 : 28)), history: [...run.history, { tactic, score, difficulty, stars }] }
}
export function loadRun() {
  try {
    const data = JSON.parse(localStorage.getItem('bastion-draft-v1'))
    if (data?.squad?.length === roles.length && Array.isArray(data.history)) return data
  } catch {}
  return newRun()
}
