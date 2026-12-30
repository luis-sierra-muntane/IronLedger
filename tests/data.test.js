import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  fresh, uid, today, monday, shift, previous, totals, weekStats, convert, parseBackup
} from '../dist/data.js'

const workout = (date, weight = 42.5) => ({
  id: uid(), name: 'Lower body', date, minutes: 33, notes: 'Easy',
  exercises: [
    { name: 'Squat', sets: [{ weight, reps: 8 }, { weight, reps: 6 }] },
    { name: 'Bodyweight lunge', sets: [{ weight: 0, reps: 10 }] }
  ]
})

function example() {
  const date = '2024-02-29'
  return {
    ...fresh(),
    workouts: [workout(date)],
    sports: [{ id: 's', name: 'Tennis', date, minutes: 60, notes: '' }],
    weights: [{ id: 'w', date, weight: 72.8 }],
    routines: [{ id: 'r', name: 'Leg day', exercises: ['Squat', 'Leg press'] }],
    draft: {
      id: 'd', name: 'Strength', date, notes: '', startedAt: Date.now(), restUntil: 0,
      exercises: [{ name: 'Squat', sets: [
        { weight: '42,5', reps: '8', done: true },
        { weight: '47.', reps: '', done: false }
      ] }]
    }
  }
}

const restore = state => parseBackup(JSON.stringify(state))

test('fresh state is independent and round-trips', () => {
  const first = fresh()
  first.workouts.push(workout(today()))
  assert.deepEqual(fresh().workouts, [])
  assert.deepEqual(restore(fresh()), fresh())
  assert.notEqual(uid(), uid())
})

test('local calendar keys and Monday weeks across year, leap day and DST boundaries', () => {
  const local = new Date(today() + 'T12:00:00')
  assert.equal(local.toDateString(), new Date().toDateString())
  assert.equal(monday('2025-01-05'), '2024-12-30')
  assert.equal(monday('2025-01-06'), '2025-01-06')
  assert.equal(shift('2024-03-01', -1), '2024-02-29')
  assert.equal(shift('2026-03-08', 1), '2026-03-09')
  assert.equal(shift('2026-11-01', 1), '2026-11-02')
})

test('conversions preserve precision until displayed', () => {
  assert.equal(convert(100, 'lb', 'kg'), 45.359237)
  assert.equal(convert('42.5', 'kg', 'kg'), 42.5)
  assert.ok(Math.abs(convert(convert(72.1, 'kg', 'lb'), 'lb', 'kg') - 72.1) < 1e-10)
})

test('volume includes completed sets only, including zero-load reps', () => {
  const state = example()
  assert.deepEqual(totals(state.workouts[0]), { sets: 3, reps: 24, volume: 595 })
  assert.deepEqual(totals(state.draft), { sets: 1, reps: 8, volume: 340 })
})

test('previous sets use the most recent matching date, including backdated logs', () => {
  const old = workout('2024-05-08', 40)
  const newer = workout('2024-05-09', 45)
  const other = workout('2024-05-10')
  other.exercises[0].name = 'Deadlift'
  const logs = [old, newer, other]
  assert.deepEqual(previous(logs, ' sqUAt '), newer.exercises[0].sets)
  assert.deepEqual(previous(logs, 'Squat', old.date), old.exercises[0].sets)
  assert.deepEqual(previous(logs, 'Squat', '2024-05-07'), [])
  assert.deepEqual(previous(logs, 'Bench'), [])
})

test('week totals count each session but only one active day for double sessions', () => {
  const state = example()
  state.workouts.push(...['2024-02-25', '2024-03-04', '2024-03-03', '2024-02-26'].map(d => workout(d)))
  assert.deepEqual(weekStats(state, '2024-03-03'), {
    days: ['2024-02-26', '2024-02-29', '2024-03-03'], sessions: 4, minutes: 159, volume: 1785
  })
})

test('backup preserves all valid records and removes unknown properties', () => {
  const original = example()
  const copy = structuredClone(original)
  copy.injected = true
  copy.workouts[0].exercises[0].sets[0].extra = 1
  assert.deepEqual(restore(copy), original)
  original.draft.editMinutes = 0
  original.draft.id = original.workouts[0].id
  original.draft.exercises = []
  assert.deepEqual(restore(original), original)
})

test('invalid and duplicate records fail before replacement', () => {
  assert.throws(() => parseBackup('{'), /JSON/)
  for (const mutate of [
    s => { s.version = 2 }, s => { s.goal = 0 }, s => { s.rest = 601 }, s => { s.unit = 'oz' },
    s => { s.weights[0].date = '2023-02-29' }, s => { s.weights[0].weight = 0 },
    s => { s.weights.push({ ...s.weights[0], id: 'different' }) },
    s => { s.workouts.push(s.workouts[0]) }, s => { s.workouts[0].exercises = [] },
    s => { s.workouts[0].exercises[0].sets = [] },
    s => { s.workouts[0].exercises[0].sets[0].reps = 1.5 },
    s => { s.workouts[0].exercises[0].sets[0].weight = -1 },
    s => { s.sports[0].minutes = 10081 }, s => { s.sports[0].name = ' '.repeat(8) },
    s => { s.routines[0].exercises = [null] },
    s => { s.draft.exercises[0].sets[1].done = true },
    s => { s.draft.restUntil = 'yesterday' }
  ]) {
    const state = example()
    mutate(state)
    assert.throws(() => restore(state), /Invalid backup/, String(mutate))
  }
})
