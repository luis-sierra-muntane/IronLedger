import { today, uid, previous, totals } from './data.js'
import { icon, esc, button, tool, number, duration, clock } from './ui.js'

const exercises=[
  'Back Squat','Bench Press','Deadlift','Dumbbell Curl','Dumbbell Row','Front Squat','Hammer Curl','Hip Thrust','Incline Bench Press','Incline Dumbbell Press','Lat Pulldown','Lateral Raise','Leg Curl','Leg Extension','Leg Press','Lunge','Overhead Press','Pull-ups','Push-Up','Romanian Deadlift','Seated Cable Row','Shoulder Press','Triceps Pushdown',
  'Barbell Curl','Barbell Row','Bulgarian Split Squat','Cable Fly','Cable Row','Calf Raise','Chest Press','Chin-Up','Crunch','Dip','Dumbbell Bench Press','Dumbbell Fly','Face Pull','Goblet Squat','Hack Squat','Hanging Leg Raise','Hip Abduction','Kettlebell Swing','Pec Deck','Rear Delt Fly','Seated Calf Raise','Shrug','Skull Crusher','Split Squat','Squat','Sumo Deadlift','Triceps Extension'
]
function library(state) {
  const recent = state.workouts.flatMap(w=>w.exercises.map(e=>e.name))
  return [...new Set([...recent,...state.routines.flatMap(r=>r.exercises),...exercises])].sort((a,b)=>a.localeCompare(b))
}

const decimal=str=>Number(String(str).replace(',','.'))
function validSet(s) {
  const kg=decimal(s.weight)
  return Number.isFinite(kg)&&kg>=0&&kg<=9999.99&&Number.isInteger(+s.reps)&&+s.reps>=1&&+s.reps<=9999
}

function copySet(set,done=false) {
  return {weight:set?(typeof set.weight==='string'?set.weight:String(+set.weight.toFixed(2))):'',reps:set?String(set.reps):'',done}
}
function exercise(state,name,date,sets,editing=false) {
  const defaults=sets||previous(state.workouts,name,date)
  return {name,sets:defaults.length?defaults.map(s=>copySet(s,editing)):[copySet()]}
}
function newDraft(state,{name='Workout',items=[],date=today(),entry,editing=false}={}) {
  const draft={id:uid(),name,date,notes:'',startedAt:Date.now(),restUntil:0,
    exercises:items.map(n=>exercise(state,n,date))}
  if (entry) {
    draft.name=entry.name
    draft.exercises=entry.exercises.map(e=>exercise(state,e.name,date,e.sets,editing))
    if(editing) Object.assign(draft,{date:entry.date,notes:entry.notes,id:entry.id,editMinutes:entry.minutes})
  }
  return draft
}
function finishDraft(draft,{name,date,notes,minutes}) {
  const exercises=draft.exercises.map(e=>({name:e.name,sets:e.sets.filter(s=>s.done).map(s=>({
    weight:decimal(s.weight),reps:+s.reps
  }))})).filter(e=>e.sets.length)
  if(!exercises.length) throw Error('Complete at least one set first.')
  return {id:draft.id,name:name.trim()||'Workout',date,notes,minutes,exercises}
}
const elapsed=d=>Math.max(0,Math.floor((Date.now()-d.startedAt)/1000))
function restBar(d){
  const seconds=d?Math.ceil((d.restUntil-Date.now())/1000):0
  if(seconds<=0)return ''
  return `<div class="rest">${icon('timer')}<span>Rest <b>${clock(seconds)}</b></span>${button('extend','+15s','extend')}${button('skip','Skip','skip')}</div>`
}

function exerciseBlock(e,i,state) {
  const d=state.draft
  const last=previous(state.workouts.filter(w=>w.id!==d.id),e.name,d.date)
  const rows=e.sets.map((set,j)=>{
    const key=`${i}:${j}`, prior=last[j]
    const field=(prop,label,inputmode,value)=>`<input type="text" inputmode="${inputmode}" data-field="${prop}" data-row="${key}" value="${esc(value)}" maxlength="${prop==='weight'?9:4}" placeholder="${prop==='weight'?'BW':'–'}" aria-label="${esc(e.name)} set ${j+1} ${label}" ${set.done?'readonly':''} autocomplete="off">`
    return `<div class="set-grid ${set.done?'done':''}">
      <span>${j+1}</span><span class="previous">${prior?`${prior.weight?number(prior.weight):'BW'} × ${prior.reps}`:'—'}</span>
      ${field('weight','weight in '+state.unit,'decimal',set.weight)}${field('reps','reps','numeric',set.reps)}
      ${button('toggle',icon('check',20),'complete',key,`aria-pressed="${set.done}" aria-label="${set.done?'Unlock':'Complete'} ${esc(e.name)} set ${j+1}"`)}
      ${tool('remove-set','close',`Remove ${e.name} set ${j+1}`,key,'tool remove-set')}
    </div>`
  }).join('')
  return `<article class="panel exercise"><div class="row"><h2>${esc(e.name)}</h2>${tool('remove-ex','trash','Remove '+e.name,i)}</div>
    ${rows?`<div class="set-grid set-labels"><span>Set</span><span>Previous</span><span>${state.unit}</span><span>Reps</span><span>Done</span></div>${rows}`:''}
    ${button('set',icon('plus',17)+'Add set','add-set',i)}
  </article>`
}

function workout(state) {
  const d=state.draft, {sets,volume}=totals(d)
  const editing=d.editMinutes!==undefined
  return `<div class="training">
    <div class="page-head workout-heading">
      <div><div class="eyebrow">${editing?'Editing workout':'In progress'}</div>${button('details',`<h1>${esc(d.name||'Workout')}</h1>${icon('edit',18)}`,'workout-name')}</div>
      ${button('finish',editing?'Save':'Finish','primary')}
    </div>
    <div class="workout-summary"><span>${icon('time',17)}<b id="elapsed">${editing?duration(d.editMinutes):clock(elapsed(d))}</b></span><span>${icon('dumbbell',17)}${sets} set${sets===1?'':'s'}</span><span>${icon('layers',17)}${number(volume)} ${state.unit}</span>${button('settings',icon('timer',17)+(state.rest?`${state.rest}s`:'Off'),'rest-setting')}</div>
    ${d.exercises.length?`<p class="hint">Leave weight blank for bodyweight. Tap ${icon('check',15)} to log a set.</p>`:''}
    ${d.exercises.map((e,i)=>exerciseBlock(e,i,state)).join('')}
    ${!d.exercises.length?`<div class="empty">${icon('dumbbell',38)}<h2>Choose your first exercise</h2><p>Search the library or add your own.</p></div>`:''}
    ${button('add-ex',icon('plus')+'Add exercise','secondary full add-ex')}
    <div class="row workout-footer">${button('details',icon('edit',16)+'Details & notes','link')}${button('discard',editing?'Cancel edit':'Discard workout','link danger')}</div>
  </div>`
}

export { workout, library, newDraft, finishDraft, copySet, validSet, exercise, elapsed, restBar, decimal }
