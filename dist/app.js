import { fresh, today, uid, parseBackup, convert, totals } from './data.js'
import { icon, esc, button, tool, number, clock } from './ui.js'
import { nav, home, history, allRoutines, routinePage } from './home.js'
import { progress, handleProgress } from './progress.js'
import { workout, newDraft, exercise, copySet, decimal, elapsed, restBar, validSet, finishDraft } from './workout.js'
import { settings, weightForm, sportForm, workoutForm, routineForm, chosenExercises, picker, results, entryDetail, preview } from './forms.js'

const $=s=>document.querySelector(s)
const main=$('main'), sheet=$('dialog'), form=()=>sheet.querySelector('form')
const key='ironledger:v1'
let state=fresh(), page='home', filter='All', day='', dayKey=today()
let selection, routineDraft, choosing=false, restoring, notifyTimer, locked=false, saved
const byID=(items,id)=>items.find(e=>e.id===id)
const routine=id=>byID(allRoutines(state),id)
const done=()=>{close(); save(); render()}
const entry=(key,item)=>{state[key]=[item,...state[key].filter(e=>e.id!==item.id)]}

function warn(text) {
  $('#warning').hidden=false
  $('#warning').textContent=text
}
function notify(message) {
  const target=sheet.open?$('#form-status'):$('#toast')
  target.textContent=message
  if(!sheet.open){
    clearTimeout(notifyTimer)
    notifyTimer=setTimeout(()=>target.textContent='',3200)
  }
}
try{
  saved=localStorage.getItem(key)
  if(saved!==null)state=parseBackup(saved)
}catch(error){
  locked=true
  warn('Saved data could not be opened. Changes are temporary. Export a backup from Settings before closing this window.')
}

function save() {
  if(locked)return
  try {
    if(localStorage.getItem(key)!==saved) {
      locked=true
      warn('Another tab changed this log. Export any changes here, then reload before continuing.')
      return
    }
    const next=JSON.stringify(state)
    localStorage.setItem(key,next)
    saved=next
    $('#warning').hidden=true
  } catch {
    warn('Storage unavailable. Changes are temporary. Export a backup before closing this window.')
  }
}
window.addEventListener('storage',e=>{
  if(e.key!==key&&e.key!==null)return
  if(sheet.open||page==='workout'){
    locked=true
    warn('Another window changed this log. Export your changes and reload before continuing.')
  } else location.reload()
})
function go(where) {
  $('#toast').textContent=''
  close()
  page=where
  if(page!=='history'){filter='All';day=''}
  window.scrollTo(0,0)
  render()
}
function render(){
  const view={home,history,routines:routinePage,progress,workout}[page]
  $('header').innerHTML=nav(page,state.unit)
  document.body.classList.toggle('training-open',page==='workout')
  main.innerHTML=(state.draft&&page!=='workout'&&page!=='home'?button('start',icon('play',14)+'Continue '+esc(state.draft.name),'resume'):'')+view(state,filter,day)
  tick()
}
function tick(){
  const d=state.draft
  if(dayKey!==today()&&!sheet.open&&page!=='workout'){dayKey=today();render();return}
  if($('#elapsed')&&d&&d.editMinutes===undefined)$('#elapsed').textContent=clock(elapsed(d))
  if(d?.restUntil&&Date.now()>=d.restUntil){
    d.restUntil=0
    save()
    notify('Rest complete')
  }
  const bar=$('#timer')
  const remaining=d?.restUntil?Math.ceil((d.restUntil-Date.now())/1000):0
  if(remaining>0&&bar.querySelector('b'))bar.querySelector('b').textContent=clock(remaining)
  else if(remaining>0||bar.firstChild)bar.innerHTML=restBar(d)
  document.body.classList.toggle('resting',remaining>0)
}
function show(title,content,mode='',id='') {
  $('#toast').textContent=''
  sheet.innerHTML=`<div class="row sheet-head"><h2 id="sheet-title">${esc(title)}</h2>${tool('close','close','Close')}</div><form data-mode="${mode}" data-id="${esc(id)}">${content}</form><p role="alert" id="form-status"></p>`
  if(!sheet.open)sheet.showModal()
  sheet.scrollTop=0
  sheet.querySelector('[autofocus]')?.focus()
}
function close(){
  sheet.close()
  choosing=false
  sheet.innerHTML=''
}
function cancel(){
  if(choosing)return editRoutine()
  if(form()?.dataset.mode==='pick'&&state.draft?.exercises.length===0&&state.draft.name==='Workout'&&!state.draft.notes&&state.draft.editMinutes===undefined){
    state.draft=null
    save()
    return go('home')
  }
  close()
}
sheet.addEventListener('cancel',e=>{e.preventDefault();cancel()})
sheet.addEventListener('click',e=>{
  if(e.target!==sheet)return
  const r=sheet.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)cancel()
})
function confirmAction(title,text,action,label,id='') {
  show(title,`<p class="helper">${esc(text)}</p><div class="actions">${button('close','Cancel')}${button(action,label,'primary',id)}</div>`)
}
function launch(options,pick=false) {
  if(state.draft) {
    show('Workout in progress',`<p class="helper">Finish or discard your current workout before starting another one.</p>${button('start','Continue workout','primary full')}`)
    return
  }
  state.draft=newDraft(state,options)
  save()
  go('workout')
  if(pick)show('Add exercise',picker(state),'pick')
}
function editRoutine(){
  choosing=false
  show(routineDraft.id?'Edit routine':'New routine',routineForm(routineDraft),'routine')
  $('#chosen').innerHTML=chosenExercises(routineDraft.exercises)
}
function exportLog(){
  const file=new Blob([JSON.stringify(state,null,2)],{type:'application/json'})
  const link=document.createElement('a')
  link.href=URL.createObjectURL(file)
  link.download=`ironledger-backup-${today()}.json`
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
function showSettings(unitsOnly){
  show(unitsOnly?'Weight unit':'Settings',settings(state,unitsOnly),'settings')
  if(!unitsOnly){
    const message=$('#offline')
    message.textContent='Offline access requires a secure install. Open the app over HTTPS or localhost.'
    if('serviceWorker' in navigator){
      message.textContent='Preparing offline access…'
      navigator.serviceWorker.ready.then(()=>message.textContent='Ready offline on this device.')
    }
  }
}
function handle(buttonElement){
  const {action,id,key:group}=buttonElement.dataset
  const d=state.draft
  const [i,j]=(id||'').split(':').map(Number)
  const ex=d?.exercises[i], set=ex?.sets[j]
  const date=day||today()
  switch(action){
    case 'go': day=''; filter='All'; return go(id)
    case 'close': return cancel()
    case 'day': day=id; filter='All'; return go('history')
    case 'filter': filter=id; return render()
    case 'reset-day': day=''; return render()
    case 'settings': case 'units': return showSettings(action==='units')
    case 'log':return show('Log entry',`<div class="choices">${button('start',icon('dumbbell')+(d?'Resume workout':'Start workout'))}${button('sport',icon('activity')+'Log sport')}${button('weight',icon('scale')+'Log weight')}</div>`)
    case 'sport':return show('Log sport',sportForm(state,date),'sport')
    case 'sport-name': form().elements.namedItem('name').value=id;return
    case 'weight':return show('Log weight',weightForm(state,date),'weight')
    case 'start': return d?go('workout'):launch({date},true)
    case 'routine': return launch({name:routine(id).name,items:routine(id).exercises})
    case 'repeat': return launch({entry:byID(state.workouts,id)})
    case 'entry': {
      const item=byID(state[group],id)
      selection={group,item}
      return show(item.name||`${number(item.weight)} ${state.unit}`,entryDetail(item,group,state.unit))
    }
    case 'edit':{
      const {item,group}=selection
      if(group==='workouts')return launch({entry:item,editing:true})
      return group==='sports'?show('Edit sport',sportForm(state,date,item),'sport',item.id):show('Edit weight',weightForm(state,date,item),'weight',item.id)
    }
    case 'delete':return confirmAction('Delete entry?',`This will remove ${selection.item.name||'this weigh-in'} from your log. This cannot be undone.`,'deleted','Delete')
    case 'deleted': {
      const {group,item}=selection
      state[group]=state[group].filter(e=>e.id!==item.id)
      if(group==='workouts'&&d?.id===item.id)state.draft=null
      done();return notify('Deleted')
    }
    case 'preview': {
      const item=routine(id)
      selection={group:'routines',item}
      return show(item.name,preview(item,!!byID(state.routines,id)))
    }
    case 'create':{
      const item=routine(id)
      routineDraft={name:item?.name||'',exercises:[...(item?.exercises||[])],id:byID(state.routines,id)?.id}
      return editRoutine()
    }
    case 'choose':
      routineDraft.name=form().elements.namedItem('name').value
      choosing=true
      return show('Add exercise',picker(state),'pick')
    case 'unchoose':routineDraft.exercises.splice(i,1);$('#chosen').innerHTML=chosenExercises(routineDraft.exercises);return
    case 'add-ex':return show('Add exercise',picker(state),'pick')
    case 'pick':{
      const names=choosing?routineDraft.exercises:d.exercises.map(e=>e.name)
      if(names.some(n=>n.toLowerCase()===id.toLowerCase()))return notify('Already added. Use Add set for more sets.')
      if(choosing){routineDraft.exercises.push(id);return editRoutine()}
      d.exercises.push(exercise(state,id,d.date))
      done()
      $('.exercise:last-of-type')?.scrollIntoView({block:'nearest'})
      return
    }
    case 'details':return show('Workout details',workoutForm(d,false),'details')
    case 'finish':
      if(!totals(d).sets)return notify('Tap the check next to a set to log it first.')
      return show(d.editMinutes!==undefined?'Save changes':'Finish workout',workoutForm(d,true),'finish')
    case 'discard':return confirmAction(d.editMinutes!==undefined?'Cancel changes?':'Discard workout?',d.editMinutes!==undefined?'Your original session will be kept.':'The sets in this workout will be lost.','discarded','Discard')
    case 'discarded':state.draft=null;save();return go('home')
    case 'set':ex.sets.push(copySet(ex.sets.at(-1)));done();return
    case 'toggle':
      if(!validSet(set)){
        const input=document.querySelector(`[data-row="${id}"][data-field="${!(decimal(set.weight)>=0&&decimal(set.weight)<=9999.99)?'weight':'reps'}"]`)
        input.focus()
        return notify('Enter 1–9,999 reps and a valid weight or leave weight blank.')
      }
      set.done=!set.done
      if(d.editMinutes===undefined)d.restUntil=set.done&&state.rest?Date.now()+state.rest*1000:0
      return done()
    case 'remove-set':
      if(set.done)return confirmAction('Remove completed set?',`Remove set ${j+1} of ${ex.name}?`,'drop', 'Remove',id)
      ex.sets.splice(j,1);return done()
    case 'drop':ex.sets.splice(j,1);return done()
    case 'remove-ex':
      if(ex.sets.some(s=>s.done))return confirmAction('Remove exercise?',`Remove ${ex.name} and its completed sets?`,'drop-ex','Remove',id)
      d.exercises.splice(i,1);return done()
    case 'drop-ex':d.exercises.splice(i,1);return done()
    case 'extend':d.restUntil+=15000;save();return tick()
    case 'skip':d.restUntil=0;save();return tick()
    case 'export':return exportLog()
    case 'import':return $('#import-file').click()
    case 'restore':state=restoring;restoring=null;save();go('home');return notify('Backup restored')
  }
}

function setUnit(unit){
  if(unit===state.unit)return
  const next=structuredClone(state)
  const update=s=>{
    const value=convert(decimal(s.weight),state.unit,unit)
    if(!Number.isFinite(value)||value>9999.99)throw Error('Check for incomplete or out-of-range weights before converting.')
    s.weight=typeof s.weight==='string'?(s.weight?String(+value.toFixed(2)):''):value
  }
  next.weights.forEach(update)
  for(const session of [...next.workouts,next.draft].filter(Boolean)){
    for(const e of session.exercises)e.sets.forEach(update)
  }
  next.unit=unit
  state=next
}

sheet.addEventListener('submit',event=>{
  event.preventDefault()
  const {mode,id}=form().dataset
  const data=Object.fromEntries(new FormData(form()))
  const d=state.draft
  switch(mode){
    case 'pick':return $('.library button')?.click()
    case 'settings':
      try {setUnit(data.unit)}catch(e){return notify(e.message)}
      if(data.goal)state.goal=+data.goal
      if(data.rest)state.rest=+data.rest
      if(!state.rest&&state.draft)state.draft.restUntil=0
      return done()
    case 'weight': {
      const weight=decimal(data.weight)
      if(!(weight>0&&weight<=9999.99)||!/^\d*[.,]?\d{0,2}$/.test(data.weight))return notify('Enter a positive weight with up to two decimal places.')
      const existing=state.weights.find(w=>w.date===data.date)
      if(id&&existing&&existing.id!==id)return notify('There is already a weigh-in for this day. Edit that entry instead.')
      entry('weights',{id:id||existing?.id||uid(),date:data.date,weight})
      done();return notify('Body weight saved')
    }
    case 'sport':
      entry('sports',{id:id||uid(),name:data.name.trim(),minutes:+data.minutes,date:data.date,notes:data.notes})
      done();return notify('Activity saved')
    case 'routine':
      if(!routineDraft.exercises.length)return notify('Add at least one exercise.')
      entry('routines',{id:routineDraft.id||uid(),name:data.name.trim(),exercises:routineDraft.exercises})
      done();return notify('Routine saved')
    case 'details':Object.assign(d,{name:data.name.trim(),notes:data.notes,date:data.date});return done()
    case 'finish':{
      const item=finishDraft(d,{...data,minutes:+data.minutes})
      entry('workouts',item)
      if(data.routine)entry('routines',{id:uid(),name:item.name,exercises:item.exercises.map(e=>e.name)})
      state.draft=null
      save();go('home');return notify('Workout saved')
    }
  }
})

document.addEventListener('click',e=>{
  if(page==='progress'&&!sheet.open&&handleProgress(e.target))return render()
  const b=e.target.closest('button[data-action]')
  if(b&&!b.disabled)handle(b)
})
document.addEventListener('change',async e=>{
  if(e.target.id==='import-file'){
    const file=e.target.files[0]
    if(!file)return
    e.target.value=''
    if(locked)return notify('Reload with browser storage enabled before restoring.')
    try{
      const data=parseBackup(await file.text())
      if(!sheet.open||!$('#import-file'))return
      restoring=data
      return confirmAction('Replace your log?',`This backup has ${data.workouts.length} workouts, ${data.sports.length} sports entries, ${data.weights.length} weigh-ins and ${data.routines.length} routines. Replacing this log also replaces any active workout and settings. Export first to keep a copy.`,'restore','Replace log')
    }catch(error){return notify(error.message)}
  }
  if(page==='progress'&&!sheet.open&&handleProgress(e.target))render()
})
document.addEventListener('input',e=>{
  const t=e.target
  if(t.name==='query'){
    $('.library').innerHTML=results(state,t.value)
    $('#form-status').textContent=''
    return
  }
  if(t.dataset.row){
    const [i,j]=t.dataset.row.split(':')
    const set=state.draft.exercises[i].sets[j], field=t.dataset.field
    if(set.done)return
    if(!(field==='weight'?/^\d{0,4}([.,]\d{0,2})?$/:/^\d{0,4}$/).test(t.value)){
      t.value=set[field]
      return
    }
    set[field]=t.value
    save()
  }
})
document.addEventListener('focusin',e=>{if(e.target.dataset.row)e.target.select()})
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.dataset.row){
    const row=e.target.closest('.set-grid')
    e.preventDefault()
    if(e.target.dataset.field==='weight')row.querySelector('[data-field="reps"]').focus()
    else row.querySelector('.complete').click()
  }
})
render()
setInterval(tick,1000)
if ('serviceWorker' in navigator) {
  const worker = navigator.serviceWorker
  let controlled = !!worker.controller
  worker.addEventListener('controllerchange', () => {
    // Only refresh an idle dashboard. Other screens pick up the release on the next launch.
    if (controlled && page === 'home' && !state.draft && !sheet.open && $('#warning').hidden) {
      location.reload()
    }
    controlled = true
  })
  worker.register('./sw.js', {updateViaCache: 'none'}).then(registration => {
    let lastCheck = Date.now()
    const checkForUpdate = () => {
      if (document.hidden || !navigator.onLine || Date.now() - lastCheck < 15 * 60 * 1000) return
      lastCheck = Date.now()
      // A weak gym connection should leave the last working cache intact.
      registration.update().catch(() => {})
    }
    document.addEventListener('visibilitychange', checkForUpdate)
    window.addEventListener('online', checkForUpdate)
  }).catch(() => {
    if (!worker.controller) warn('Offline setup failed. Reopen this page online to retry.')
  })
}
