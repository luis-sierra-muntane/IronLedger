import { icon, esc, button, tool, number, stamp, duration } from './ui.js'
import { today, totals } from './data.js'
import { library, elapsed } from './workout.js'

const field=(label,name,value='',attrs='')=>`<label>${label}<input name="${name}" value="${esc(value)}" ${attrs}></label>`
const dateField=(date=today())=>field('Date','date',date,`type="date" min="1900-01-01" max="${today()}" required`)
const nameField=(label,value,extra='')=>field(label,'name',value,`required maxlength="80" pattern=".*\\S.*" ${extra}`)
const minutesField=(minutes,min=0)=>field('Minutes','minutes',minutes,`type="number" inputmode="numeric" min="${min}" max="10080" required`)
const notesField=(value='')=>`<label>Notes <span class="muted">(optional)</span><textarea name="notes" maxlength="2000" rows="2" placeholder="How did it go?">${esc(value)}</textarea></label>`
const submit=label=>`<button class="primary full" type="submit">${label}</button>`
const options=(list,current)=>list.map(([value,label])=>`<option value="${esc(value)}" ${current===value?'selected':''}>${esc(label)}</option>`).join('')
const selector=(label,name,list,current)=>`<label>${label}<select name="${name}">${options(list,current)}</select></label>`
const unitField=unit=>selector('Weight unit','unit',[['kg','Kilograms (kg)'],['lb','Pounds (lb)']],unit)
const unitNote='<p class="helper">Changing units converts your logged weights and active workout.</p>'
function settings(state,unitsOnly){
  if(unitsOnly)return unitField(state.unit)+unitNote+submit('Save unit')
  return `${unitField(state.unit)}${unitNote}
    ${selector('Weekly goal','goal',Array.from({length:7},(_,i)=>[i+1,`${i+1} active day${i?'s':''}`]),state.goal)}
    ${selector('Rest after each set','rest',[...new Set([0,30,45,60,90,120,150,180,240,300,state.rest])].sort((a,b)=>a-b).map(n=>[n,n?n+' seconds':'Off']),state.rest)}
    ${submit('Save settings')}
    <hr><h3>Data & backups</h3><p class="helper">Your log lives in this browser or app on this device. Export a backup regularly and before switching devices or clearing site data.</p>
    <div class="actions">${button('export',icon('download',18)+'Export')}${button('import',icon('upload',18)+'Restore')}<input hidden type="file" accept=".json,application/json" id="import-file"></div>
    <p class="helper" id="offline">Checking offline access…</p>`
}

function weightForm(state,date=today(),entry) {
  const item=entry||state.weights.find(e=>e.date===date)
  return `${field(`Body weight (${state.unit})`,'weight',item?+item.weight.toFixed(2):'','required type="text" inputmode="decimal" maxlength="9" placeholder="0.0" autofocus')}
    ${dateField(item?.date||date)}<p class="helper">One weigh-in per day. Saving again updates that day's entry.</p>${submit('Save weight')}`
}

function sportForm(state,date=today(),entry) {
  const sports=[...new Set([...state.sports.map(e=>e.name),'Running','Cycling','Swimming','Football','Tennis','Walking','Basketball','Yoga'])].slice(0,8)
  return `${nameField('Sport or activity',entry?.name,'placeholder="Enter a sport" autofocus')}
    <div class="chips">${sports.map(s=>button('sport-name',esc(s),'chip',s)).join('')}</div>
    <div class="paired">${minutesField(entry?.minutes??30,1)}${dateField(entry?.date||date)}</div>
    ${notesField(entry?.notes)}${submit('Save activity')}`
}

function workoutForm(d,finishing) {
  const minutes=d.editMinutes??Math.min(10080,Math.round(elapsed(d)/60))
  const count=d.exercises.flatMap(e=>e.sets).filter(s=>!s.done).length
  return `${nameField('Workout name',d.name)}
    ${finishing?`<div class="paired">${minutesField(minutes)}${dateField(d.date)}</div>`:dateField(d.date)}
    ${notesField(d.notes)}
    ${finishing&&count?`<p class="notice">Only checked sets will be saved. ${count} unchecked set${count>1?'s':''} will be left out.</p>`:''}
    ${finishing&&d.editMinutes===undefined?'<label class="inline"><input name="routine" type="checkbox"> Save exercises as a routine</label>':''}
    ${submit(finishing?'Save workout':'Save details')}`
}

function routineForm(item={exercises:[]}) {
  return `${nameField('Routine name',item.name,'placeholder="e.g. Upper body"')}
    <div id="chosen"></div>${button('choose',icon('plus')+'Add exercise','secondary full')}${submit('Save routine')}`
}
function chosenExercises(items) {
  return items.map((n,i)=>`<div class="row chosen"><span>${i+1}. ${esc(n)}</span>${tool('unchoose','close','Remove '+n,i)}</div>`).join('')
}

function picker(state){
  return `<div class="search">${icon('search')}${field('','query','','placeholder="Find or create an exercise" maxlength="80" autocomplete="off" aria-label="Exercise name" autofocus')}</div>
    <div class="library">${results(state,'')}</div>`
}
function results(state,query){
  const term=query.trim().toLowerCase()
  const items=library(state).filter(s=>s.toLowerCase().includes(term))
  return `${term&&!items.some(s=>s.toLowerCase()===term)?button('pick',icon('plus')+'Create “'+esc(query.trim())+'”','choice create',query.trim()):''}
    ${items.map(n=>button('pick',esc(n)+icon('plus',17),'choice',n)).join('')}`
}

function entryDetail(entry,key,unit) {
  const date=stamp(entry.date,{dateStyle:'long'}), lifting=key==='workouts'
  return `<div class="log-meta">${date}${key!=='weights'?` · ${duration(entry.minutes)}`:''}</div>
    ${lifting?`<div class="helper">${totals(entry).sets} sets · ${number(totals(entry).volume)} ${unit} lifted</div>
    ${entry.exercises.map(e=>`<div class="logged"><h3>${esc(e.name)}</h3>${e.sets.map(s=>`<span>${s.weight?number(s.weight)+' '+unit:'BW'} × ${s.reps}</span>`).join('')}</div>`).join('')}`:''}
    ${entry.notes?`<p class="note-copy">${esc(entry.notes)}</p>`:''}
    ${lifting?button('repeat',icon('play',16)+'Repeat workout','primary full',entry.id):''}
    <div class="actions">${button('edit',icon('edit',17)+'Edit')}${button('delete',icon('trash',18)+'Delete','secondary danger')}</div>`
}

function preview(item,custom) {
  return `<ol class="move-list">${item.exercises.map(n=>`<li>${esc(n)}</li>`).join('')}</ol>
    ${button('routine',icon('play',16)+'Start routine','primary full',item.id)}
    <div class="actions">${button('create',icon('edit',18)+(custom?'Edit':'Customize a copy'),'secondary',item.id)}${custom?button('delete',icon('trash',18)+'Delete','secondary danger'):''}</div>`
}

export { settings, weightForm, sportForm, workoutForm, routineForm, chosenExercises, picker, results, entryDetail, preview }
