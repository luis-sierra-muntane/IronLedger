import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh } from '../dist/data.js'
import { progress } from '../dist/progress.js'

const lift = (name, reps) => ({ name, sets: reps.map(n => ({ weight: 50, reps: n })) })
const session = (date, ...exercises) => ({ name: 'Gym', date, exercises })

test('the set record is per lift and per workout, even with multiple sessions in one day', () => {
  const state = fresh()
  state.workouts = [
    session('2026-06-02', lift('Squat', [20, 15]), lift('Bench', [8, 8, 8, 8])),
    session('2026-06-02', lift('Squat', [12, 12])),
    session('2026-06-01', lift('Squat', [5, 5, 5]))
  ]
  const html = progress(state)
  assert.match(html, /Most sets in a workout<\/span>\s*<strong>3 sets<\/strong><span class="muted">Jun 1, 2026/)
  assert.doesNotMatch(html, /Most reps in a set/)
  assert.match(html, /Daily reps/)
  assert.match(html, /50 kg × 20/)
})

test('one completed set uses the singular and ignores draft sets', () => {
  const state = fresh()
  state.workouts = [session('2026-06-04', lift('Squat', [12]))]
  state.draft = session('2026-06-05', lift('Squat', [5, 5, 5]))
  assert.match(progress(state), /Most sets in a workout<\/span>\s*<strong>1 set<\/strong>/)
})
