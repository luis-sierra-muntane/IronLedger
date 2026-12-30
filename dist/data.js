export function fresh() {
  return {
    version: 1, unit: 'kg', goal: 4, rest: 90,
    workouts: [], sports: [], weights: [], routines: [], draft: null
  }
}

export function uid() {
  return crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)),
    byte => byte.toString(16).padStart(2, '0')).join('')
}

export function today() {
  const now = new Date()
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map(n => String(n).padStart(2, '0')).join('-')
}

// Date keys represent local calendar days. Shift them in UTC so DST never adds or drops a day.
export function shift(date, days) {
  const d = new Date(date + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export function monday(date) {
  const day = new Date(date + 'T00:00:00Z').getUTCDay()
  return shift(date, 1 - (day || 7))
}

export function convert(value, fromUnit, toUnit) {
  if (fromUnit === toUnit) return Number(value)
  return fromUnit === 'lb' ? value * 0.45359237 : value / 0.45359237
}

export function totals(workout) {
  const result = { sets: 0, reps: 0, volume: 0 }
  for (const exercise of workout.exercises) {
    for (const set of exercise.sets) {
      if (set.done === false) continue
      result.sets++
      result.reps += Number(set.reps)
      const weight = typeof set.weight === 'string' ? set.weight.replace(',', '.') : set.weight
      result.volume += weight * set.reps
    }
  }
  return result
}

export function previous(workouts, name, before) {
  const key = name.trim().toLowerCase()
  let latest = ''
  let sets = []
  for (const workout of workouts) {
    if (workout.date <= latest || (before && workout.date > before)) continue
    const exercise = workout.exercises.find(e => e.name.trim().toLowerCase() === key)
    if (exercise) {
      latest = workout.date
      sets = exercise.sets
    }
  }
  return sets
}

export function weekStats(state, date) {
  const start = monday(date)
  const end = shift(start, 6)
  const days = new Set()
  let sessions = 0, minutes = 0, volume = 0
  for (const entry of [...state.workouts, ...state.sports]) {
    if (entry.date < start || entry.date > end) continue
    days.add(entry.date)
    sessions++
    minutes += entry.minutes
    if (entry.exercises) volume += totals(entry).volume
  }
  return { days: [...days].sort(), sessions, minutes, volume }
}

// Rebuild the schema field by field. Never merge a backup into the current data.
function check(ok, field) {
  if (!ok) throw new Error(`Invalid backup. Check ${field}.`)
}

function object(value, field) {
  check(value && typeof value === 'object' && !Array.isArray(value), field)
  return value
}

function list(value, field, allowEmpty = false) {
  check(Array.isArray(value) && (allowEmpty || value.length > 0), field)
  return value
}

function string(value, field, max = 80, allowEmpty = false) {
  check(typeof value === 'string' && value.length <= max && (allowEmpty || value.trim()), field)
  return value
}

function id(value) {
  check(typeof value === 'string' && /^[a-zA-Z0-9._:-]{1,128}$/.test(value), 'record IDs')
  return value
}

function day(value) {
  check(typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !value.startsWith('0000') && Number.isFinite(Date.parse(value)) && shift(value, 0) === value,
    'calendar dates')
  return value
}

function integer(value, field, min, max) {
  check(Number.isInteger(value) && value >= min && value <= max, field)
  return value
}

function mass(value, body = false) {
  check(Number.isFinite(value) && (body ? value > 0 : value >= 0) && value <= 9999.99,
    body ? 'body weight' : 'set weight')
  return value
}

const notes = value => string(value, 'notes', 2000, true)
const minutes = value => integer(value, 'duration', 0, 10080)
const timestamp = value => integer(value, 'timer values', 0, 8640000000000000)
const reps = value => integer(value, 'repetitions', 1, 9999)

function session(entry) {
  return {
    id: id(entry.id), name: string(entry.name, 'session names'), date: day(entry.date),
    minutes: minutes(entry.minutes), notes: notes(entry.notes)
  }
}

// Keep logs from the original Pull-Up label connected to the renamed exercise.
function exerciseName(value) {
  const name = string(value, 'exercise names')
  return name === 'Pull-Up' ? 'Pull-ups' : name
}

function exercises(items, draft = false) {
  return list(items, 'exercises', draft).map(item => {
    object(item, 'exercise entries')
    const name = exerciseName(item.name)
    const sets = list(item.sets, 'sets', draft).map(set => {
      object(set, 'set entries')
      if (!draft) return { weight: mass(set.weight), reps: reps(set.reps) }

      // Incomplete draft rows may have empty inputs or a partially typed decimal.
      const weight = string(set.weight, 'draft weights', 32, true)
      const count = string(set.reps, 'draft repetitions', 32, true)
      check(typeof set.done === 'boolean' && /^\d*(?:[.,]\d*)?$/.test(weight) &&
        /^\d*$/.test(count), 'draft sets')
      if (set.done) {
        mass(Number(weight.replace(',', '.')))
        reps(Number(count))
      }
      return { weight, reps: count, done: set.done }
    })
    return { name, sets }
  })
}

function parseDraft(item) {
  if (item === null) return null
  object(item, 'current workout')
  const draft = {
    id: id(item.id), name: string(item.name, 'workout name', 80, true), date: day(item.date),
    startedAt: timestamp(item.startedAt), restUntil: timestamp(item.restUntil),
    notes: notes(item.notes), exercises: exercises(item.exercises, true)
  }
  if (item.editMinutes !== undefined) draft.editMinutes = minutes(item.editMinutes)
  return draft
}

function collection(entries, field, parse) {
  const ids = new Set()
  return list(entries, field, true).map(entry => {
    const clean = parse(object(entry, field))
    check(!ids.has(clean.id), `duplicate IDs in ${field}`)
    ids.add(clean.id)
    return clean
  })
}

export function parseBackup(text) {
  let data
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('Select a valid IronLedger JSON backup.')
  }
  object(data, 'the file format')
  check(data.version === 1, 'the backup version')
  check(['kg', 'lb'].includes(data.unit), 'the weight unit')
  const weights = collection(data.weights, 'weigh-ins', item => ({
    id: id(item.id), date: day(item.date), weight: mass(item.weight, true)
  }))
  check(new Set(weights.map(w => w.date)).size === weights.length, 'duplicate weigh-in dates')
  return {
    version: 1, unit: data.unit,
    goal: integer(data.goal, 'the weekly goal', 1, 7),
    rest: integer(data.rest, 'the rest timer', 0, 600),
    workouts: collection(data.workouts, 'workouts', item => ({
      ...session(item), exercises: exercises(item.exercises)
    })),
    sports: collection(data.sports, 'sports', session),
    weights,
    routines: collection(data.routines, 'routines', item => ({
      id: id(item.id), name: string(item.name, 'routine names'),
      exercises: list(item.exercises, 'routine exercises').map(exerciseName)
    })),
    draft: parseDraft(data.draft)
  }
}
