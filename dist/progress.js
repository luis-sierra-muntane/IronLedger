import { today, shift, monday, weekStats, totals } from './data.js'
import { icon, esc, button, newest, stamp, number as fmt, duration } from './ui.js'

const view = { tab: 'lifts', lift: '', metric: 'weight', activity: 'all', weekly: 'days', date: '' }
const key = name => name.trim().toLowerCase()
const date = (d, full = false) => stamp(d, {
  month: 'short', day: 'numeric', year: full ? 'numeric' : undefined
})
const action = (name, label) => button(name, icon('plus', 18) + label, 'primary')

export function handleProgress(target) {
  const el = target.closest('[data-progress]')
  if (!el || el.value === view[el.dataset.progress]) return false
  view.date = ''
  view[el.dataset.progress] = el.value
  return true
}

function switcher(field, options) {
  return `<div class="pg-switch">${Object.entries(options).map(([value, label]) =>
    `<button data-progress="${field}" value="${value}" aria-pressed="${view[field] === value}">${label}</button>`
  ).join('')}</div>`
}

function picker(field, label, items) {
  if (!items.has(view[field])) view[field] = items.keys().next().value
  return `<select class="pg-pick" data-progress="${field}" aria-label="${label}">${[...items].map(([value, name]) =>
    `<option value="${esc(value)}" ${value === view[field] ? 'selected' : ''}>${esc(name)}</option>`
  ).join('')}</select>`
}

function empty(symbol, title, text, button) {
  return `<section class="panel pg-empty"><span class="pg-icon">${icon(symbol, 30)}</span>
    <h2>${title}</h2><p class="muted">${text}</p>${button}</section>`
}

function summary(title, rows) {
  return `<section class="panel pg-summary"><h2>${title}</h2>${rows.map(([symbol, label, value, detail]) =>
    `<div><span class="pg-icon">${icon(symbol, 22)}</span><div><span class="muted">${label}</span>
      <strong>${value}</strong><span class="muted">${detail}</span></div></div>`
  ).join('')}</section>`
}

// Space points by actual calendar distance, even when several weeks were skipped.
function line(points, mini = false) {
  const first = points[0], last = points.at(-1)
  const values = points.map(p => p.value)
  const low = Math.min(...values), high = Math.max(...values)
  const span = Math.max(high - low, 0.5)
  const step = Math.max(0.1, 10 ** Math.floor(Math.log10(span)) / 2)
  const bottom = Math.max(0, Math.floor((low - span * 0.12) / step) * step)
  const top = Math.ceil((high + span * 0.12) / step) * step
  const path = points.map(({ date: d, value }) => {
    const x = points.length === 1 ? 50 :
      100 * (Date.parse(d) - Date.parse(first.date)) / (Date.parse(last.date) - Date.parse(first.date))
    return [x, 100 * (top - value) / (top - bottom)]
  })
  const coords = path.map(([x, y]) => x.toFixed(3) + ',' + y.toFixed(3)).join(' ')
  const id = mini ? 'pg-mini' : 'pg-fill'
  const svg = `<svg class="${mini ? 'pg-spark' : 'pg-line'}" width="100%" height="${mini ? 58 : 156}"
    viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
      <stop stop-color="currentColor" stop-opacity=".26"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/>
    </linearGradient></defs>
    <polygon points="0,100 ${coords} 100,100" fill="url(#${id})" opacity="${path.length > 1 ? 1 : 0}"/>
    <polyline points="${coords}" stroke="currentColor" fill="none" stroke-width="2.6" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
    ${mini ? `<path d="M${path.at(-1).join(' ')}h0" stroke="currentColor" stroke-width="7" stroke-linecap="round" vector-effect="non-scaling-stroke"/>` : ''}
  </svg>`
  if (mini) return svg
  const selected = points.findIndex(p => p.date === view.date)
  const active = selected < 0 ? points.length - 1 : selected
  const markers = path.map(([x, y], i) =>
    `<button style="left:${x}%;top:${y}%" data-progress="date" value="${points[i].date}"
      aria-pressed="${active === i}" aria-label="${date(points[i].date, true)}, ${fmt(values[i])}"></button>`
  ).join('')
  return `<div class="pg-plot">
    <div class="pg-axis">${[top, (top + bottom) / 2, bottom].map(v => `<span>${fmt(v)}</span>`).join('')}</div>
    <div class="pg-graph">${svg}${markers}</div>
    <div class="pg-dates">${points.length === 1 ? 'Log another day to see your trend' :
      `<span>${date(first.date, true)}</span><span>${date(last.date, true)}</span>`}</div></div>`
}

export function spark(weights) {
  const data = [...weights].sort(newest).slice(0, 30).reverse()
  return data.length ? line(data.map(w => ({ date: w.date, value: w.weight })), true) : ''
}

function readout(points, unit, weekly = false) {
  const point = points.find(p => p.date === view.date) ?? points.at(-1)
  if (point.value === 1 && ['days', 'sessions', 'reps'].includes(unit)) unit = unit.slice(0, -1)
  return `<div class="pg-readout"><strong>${fmt(point.value)} <small>${unit}</small></strong>
    <span class="muted">${weekly ? 'Week of ' : ''}${date(point.date, true)}</span></div>`
}

function lifts(state) {
  const names = new Map()
  const logs = [...state.workouts].sort(newest)
  for (const log of logs) for (const ex of log.exercises) names.set(key(ex.name), ex.name)
  if (!names.size) return empty('dumbbell', 'Track your lifts',
    'Finish a workout to see your sets, training volume and personal records.',
    action('start', state.draft ? 'Resume workout' : 'Start workout'))
  const select = picker('lift', 'Exercise', names)
  const sessions = [], daily = new Map()
  for (const log of logs) {
    const exercises = log.exercises.filter(ex => key(ex.name) === view.lift)
    if (!exercises.length) continue
    const sets = exercises.flatMap(ex => ex.sets)
    const weight = Math.max(...sets.map(s => s.weight))
    const { volume, reps } = totals({ exercises })
    sessions.push({ ...log, sets, weight, volume, setCount: sets.length })
    const day = daily.get(log.date) || { date: log.date, weight: 0, volume: 0, reps: 0 }
    day.weight = Math.max(day.weight, weight)
    day.volume += volume
    day.reps += reps
    daily.set(log.date, day)
  }
  const points = [...daily.values()].reverse().map(d => ({ date: d.date, value: d[view.metric] }))
  const unit = state.unit
  const record = (field, symbol, label, suffix) => {
    const best = sessions.reduce((a, b) => a[field] >= b[field] ? a : b)
    const labelUnit = suffix === 'sets' && best[field] === 1 ? 'set' : suffix
    return [symbol, label, fmt(best[field]) + ' ' + labelUnit, date(best.date, true)]
  }
  return `<div class="pg-grid"><section class="panel pg-main">${select}
    ${switcher('metric', { weight: 'Top weight', volume: 'Daily volume', reps: 'Daily reps' })}
    ${readout(points, view.metric === 'reps' ? 'reps' : unit)}${line(points)}</section>
    ${summary('Personal records', [
      record('weight', 'trophy', 'Heaviest lift', unit),
      record('setCount', 'layers', 'Most sets in a workout', 'sets'),
      record('volume', 'dumbbell', 'Highest session volume', unit)
    ])}</div>
    <section class="panel pg-log"><h2>Set history</h2>${sessions.map(s =>
      `<div><div><strong>${esc(s.name)}</strong><span class="muted">${date(s.date, true)}</span></div>
        <div class="pg-sets">${s.sets.map(set => `<span>${set.weight ? fmt(set.weight) + ' ' + unit : 'BW'} × ${set.reps}</span>`).join('')}</div></div>`
    ).join('')}</section>`
}

function body(state) {
  const button = action('weight', 'Log weight')
  if (!state.weights.length) return empty('scale', 'See your weight trend',
    'Record your first weigh-in to start a chart.', button)
  const rows = [...state.weights].sort(newest)
  const points = rows.map(w => ({ date: w.date, value: w.weight })).reverse()
  const change = rows[0].weight - rows.at(-1).weight
  const mean = rows.reduce((n, row) => n + row.weight, 0) / rows.length
  const mass = n => fmt(n) + ' ' + state.unit
  return `<div class="pg-grid"><section class="panel pg-main">
    <div class="pg-head"><h2>Weight trend</h2>${button}</div>
    ${readout(points, state.unit)}${line(points)}</section>
    ${summary('All weigh-ins', [
      ['scale', 'Latest', mass(rows[0].weight), date(rows[0].date, true)],
      ['trending', 'Total change', rows.length > 1 ? (change > 0 ? '+' : '') + mass(change) : '—', 'Since ' + date(rows.at(-1).date, true)],
      ['activity', 'Average weight', mass(mean), rows.length + (rows.length === 1 ? ' weigh-in' : ' weigh-ins')]
    ])}</div>
    <section class="panel pg-log"><h2>Weight history</h2>${rows.map(w =>
      `<div><span>${date(w.date, true)}</span><strong>${mass(w.weight)}</strong></div>`
    ).join('')}</section>`
}

function activity(state) {
  if (!state.sports.length && !state.workouts.length) return empty('activity', 'Build a training habit',
    'Track active days, session counts and training time across workouts and sports.', action('sport', 'Log sport'))
  const names = new Map([['all', 'All activities']])
  if (state.workouts.length) names.set('gym', 'Strength workouts')
  for (const sport of state.sports) names.set('sport-' + key(sport.name), sport.name)
  const select = picker('activity', 'Activity', names)
  const all = view.activity === 'all'
  const filtered = {
    workouts: all || view.activity === 'gym' ? state.workouts : [],
    sports: all ? state.sports : state.sports.filter(s => 'sport-' + key(s.name) === view.activity)
  }
  const start = monday(today())
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const date = shift(start, (i - 7) * 7)
    const stats = weekStats(filtered, date)
    return { ...stats, date, days: stats.days.length }
  })
  const points = weeks.map(w => ({ date: w.date, value: w[view.weekly] }))
  const max = view.weekly === 'days' ? 7 : Math.max(1, ...points.map(p => p.value))
  const unit = { days: 'days', minutes: 'min', sessions: 'sessions' }[view.weekly]
  const sum = field => weeks.reduce((n, w) => n + w[field], 0)
  const active = weeks.filter(w => w.days).length
  return `<div class="pg-grid"><section class="panel pg-main">${select}
    ${switcher('weekly', { days: 'Active days', sessions: 'Sessions', minutes: 'Minutes' })}
    ${readout(points, unit, true)}
    <div class="pg-bars">${points.map(p =>
      `<button data-progress="date" value="${p.date}" aria-pressed="${p.date === (view.date || start)}">
      <span>${p.value}</span><i style="height:${105 * p.value / max}px"></i>
      <span>${date(p.date).replace(' ', '<br>')}</span></button>`
    ).join('')}</div></section>
    ${summary('Last 8 weeks', [
      ['calendar', 'Active days', sum('days'), active + ' of 8 weeks active'],
      ['activity', 'Sessions', sum('sessions'), fmt(sum('sessions') / 8) + ' per week'],
      ['timer', 'Training time', duration(sum('minutes')), 'Including this week']
    ])}</div>`
}

export function progress(state) {
  return `<div class="page-head pg-header"><h1>Progress</h1>
    ${switcher('tab', { lifts: 'Lifts', body: 'Body weight', activity: 'Activity' })}</div>
    ${({ lifts, body, activity })[view.tab](state)}`
}
