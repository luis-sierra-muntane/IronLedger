import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh, parseBackup, totals, today } from '../dist/data.js'
import { newDraft, validSet, finishDraft, copySet, workout } from '../dist/workout.js'
import { home, history, starters } from '../dist/home.js'
import { progress } from '../dist/progress.js'

const info = { name: 'Leg day', minutes: 21, date: today(), notes: 'OK' }
function example() {
  const state = fresh()
  const draft = newDraft(state, {items:['Back Squat','Leg Press']})
  draft.exercises[0].sets = [
    {weight:'52,5', reps:'8', done:true},
    {weight:'', reps:'10', done:true},
    {weight:'90', reps:'4', done:false}
  ]
  return draft
}

test('history only includes checked sets, with bodyweight reps and decimal commas',()=>{
  const d = example()
  const saved = finishDraft(d,info)
  assert.equal(saved.exercises.length,1)
  assert.deepEqual(totals(saved), {sets:2, reps:18, volume:420})
  assert.deepEqual(totals(d),totals(saved))
  assert.throws(()=>finishDraft(newDraft(fresh()),info))
})

test('repeating, editing and routine prefill leave the original session untouched',()=>{
  const state=fresh()
  const entry=finishDraft(example(),info)
  state.workouts.push(entry)
  const repeat=newDraft(state,{entry})
  assert.notEqual(repeat.id,entry.id)
  assert.equal(totals(repeat).sets,0)
  const edit=newDraft(state,{entry,editing:true})
  assert.equal(edit.id,entry.id)
  assert.equal(edit.editMinutes,21)
  assert.deepEqual(totals(edit),totals(entry))
  edit.exercises[0].sets.pop()
  assert.equal(entry.exercises[0].sets.length,2)
  state.draft=newDraft(state,{items:['Back Squat']})
  assert.deepEqual(state.draft.exercises[0].sets[0],{weight:'52.5',reps:'8',done:false})
  assert.deepEqual(parseBackup(JSON.stringify(state)),state)
})

test('duplicating sets leaves checkmarks off and keeps converted loads editable',()=>{
  assert.deepEqual(copySet({weight:27.54321,reps:8}),{weight:'27.54',reps:'8',done:false})
  assert.equal(validSet({weight:'',reps:'12'}),true)
  assert.equal(validSet({weight:'0',reps:'0'}),false)
  assert.equal(validSet({weight:'-1',reps:'4'}),false)
  assert.equal(validSet({weight:'250',reps:'4.5'}),false)
})

test('custom names display as text on the dashboard, training, history and progress screens',()=>{
  const name='<img src=x onerror=bad()>'
  const state=fresh()
  state.draft=newDraft(state,{name,items:[name]})
  state.workouts.push(finishDraft(example(),{...info,name}))
  for(const html of [home(state),history(state,'All'),workout(state),progress(state)]){
    assert.ok(!html.includes(name))
    assert.ok(html.includes('&lt;img'))
  }
})

test('Pull Day follows the chosen order and reuses earlier Pull-Up logs', () => {
  const items = starters.find(r => r.id === 'pull').exercises
  assert.deepEqual(items, ['Pull-ups','Seated Cable Row','Lat Pulldown','Face Pull','Dumbbell Curl'])
  const state = fresh()
  const old = finishDraft(example(), info)
  old.exercises[0].name = 'Pull-Up'
  state.workouts.push(old)
  const draft = newDraft(parseBackup(JSON.stringify(state)), {items})
  assert.deepEqual(draft.exercises.map(e => e.name), items)
  assert.deepEqual(draft.exercises[0].sets[0], {weight:'52.5', reps:'8', done:false})
})
