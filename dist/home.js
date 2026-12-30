import { today, monday, shift, totals, weekStats } from './data.js'
import { icon, esc, button, tool, number, stamp, duration, newest } from './ui.js'
import { spark } from './progress.js'

const starters=[
  {id:'push',name:'Push Day',exercises:['Bench Press','Incline Dumbbell Press','Shoulder Press','Lateral Raise','Triceps Pushdown']},
  {id:'pull',name:'Pull Day',exercises:['Pull-ups','Seated Cable Row','Lat Pulldown','Face Pull','Dumbbell Curl']},
  {id:'legs',name:'Leg Day',exercises:['Back Squat','Romanian Deadlift','Leg Press','Leg Curl','Calf Raise']}
]

function nav(page,unit) {
  const tabs = [['home','Today','home'],['routines','Routines','dumbbell'],['history','History','history'],['progress','Progress','trending']]
  return `<div class="wrap topbar">
    ${button('go','<img src="assets/icon.svg" alt="">IRONLEDGER','brand','home','aria-label="IronLedger home"')}
    <nav aria-label="Main">${tabs.map(([id,name,key])=>button('go',icon(key,19)+name,'tab',id,id===page?'aria-current="page"':'')).join('')}</nav>
    <div class="preferences">${button('units',unit+icon('down',16),'unit','','aria-label="Weight unit, '+unit+'"')}${tool('settings','settings','Settings','','gear')}</div>
  </div>`
}

function week(state) {
  const day=today(), start=monday(day)
  const {days,sessions,minutes,volume}=weekStats(state,day)
  return `<article class="panel week"><div class="row"><h2>This week</h2>
    ${button('settings',icon('target',16)+`${days.length} / ${state.goal} days`,'goal','','aria-label="Weekly activity goal, '+days.length+' of '+state.goal+' days. Change goal"')}</div>
    <div class="weekdays">${Array.from({length:7},(_,i)=>{
      const key=shift(start,i), trained=days.includes(key)
      return `<button data-action="day" data-id="${key}" ${key>day?'disabled':''} class="${day===key?'now ':''}${trained?'trained':''}" aria-label="${stamp(key)}${trained?', active day':''}"><span>${stamp(key,{weekday:'short'})}</span><b>${trained?icon('check',18):+key.slice(-2)}</b></button>`
    }).join('')}</div>
    <div class="metrics">${[['dumbbell','Sessions',sessions],['time','Time',duration(minutes)],['layers','Volume',number(Math.round(volume))+' '+state.unit]].map(([i,k,v])=>`<div><span>${icon(i,16)}${k}</span><strong>${v}</strong></div>`).join('')}</div>
  </article>`
}

// Flow lines for each type of training. Keep these light enough to render offline on a phone.
function ribbon(i) {
  const paths = Array.from({length:25},(_,j)=>{
    const p=j/24
    switch(i%3) {
      case 0:return `M0 ${132+j} C62 ${147-j},84 ${4+j*3},141 ${35+j*2.6} S231 ${112-j*7},271 ${-40+j*3}`
      case 1:return `M0 ${150-j} Q48 ${200-j*5},119 ${80+j*1.8} T270 ${17-j*3}`
      default:return `M0 ${70+j*4} C83 ${193-j*2},120 ${-34+j},166 ${46+j*3.3} S238 ${87-j*4},275 ${4-j}`
    }
  })
  return `<svg class="ribbon" viewBox="0 0 270 148" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1">${paths.map(d=>`<path d="${d}"/>`).join('')}</g></svg>`
}

function routines(items) {
  return `<div class="routines">${items.map((r,i)=>{
    const variant=starters.findIndex(s=>s.id===r.id)
    const color=variant===-1?(i+3)%4:variant
    return `<article class="routine color${color}">
      ${ribbon(color)}
      ${button('preview',`<strong>${esc(r.name)}</strong><span>${r.exercises.length} exercise${r.exercises.length===1?'':'s'}</span>`,'routine-detail',r.id)}
      ${button('routine',icon('play',17),'play',r.id,`aria-label="Start ${esc(r.name)}" title="Start ${esc(r.name)}"`)}
    </article>`
  }).join('')}</div>`
}
const allRoutines=state=>[...state.routines,...starters]
function routinePage(state) {
  return `<div class="page-head"><h1>Routines</h1>${button('create',icon('plus')+'New routine','primary')}</div>
    ${state.routines.length?`<section><h2>Your routines</h2>${routines(state.routines)}</section>`:''}
    <section><h2>Starter routines</h2>${routines(starters)}</section>
    <p class="muted helper">Tap a routine to see its exercises, or press play to start.</p>`
}

function entries(state,filter='All') {
  return [['workouts','Workouts'],['sports','Sports'],['weights','Weight']].flatMap(([key,label])=>filter==='All'||filter===label?state[key].map(item=>({...item,key})):[]).sort(newest)
}
function list(items,unit){
  return `<div class="entries">${items.map(entry=>{
    const {key,name,minutes,weight,date,id}=entry
    const {sets,volume}=key==='workouts'?totals(entry):{}
    const [ico,title,detail]=key==='workouts'?['dumbbell',name,`${sets} set${sets!==1?'s':''} · ${number(volume)} ${unit} · ${duration(minutes)}`]:key==='sports'?['activity',name,duration(minutes)]:['scale','Body weight',`${number(weight)} ${unit}`]
    return button('entry',`<span class="entry-icon ${key}">${icon(ico,21)}</span><span class="entry-title"><strong>${esc(title)}</strong><small>${detail}</small></span><span class="date">${date===today()?'Today':stamp(date,date.slice(0,4)!==today().slice(0,4)?{day:'numeric',month:'short',year:'numeric'}:undefined)}</span>${icon('next',18)}`,'entry',id,`data-key="${key}"`)
  }).join('')}</div>`
}
function history(state,filter,day){
  const items=entries(state,filter).filter(e=>!day||day===e.date)
  return `<div class="page-head"><h1>History</h1>${button('log',icon('plus')+'Log entry','primary',day)}</div>
    <div class="filter-bar"><div class="seg">${['All','Workouts','Sports','Weight'].map(f=>button('filter',f,filter===f?'active':'',f)).join('')}</div>
    ${day?button('reset-day',stamp(day,{dateStyle:'medium'})+icon('close',16),'secondary compact'):''}</div>
    <article class="panel">${items.length?list(items,state.unit):`<div class="empty">${icon('calendar',30)}<h3>${day?'No matching entries for this day':'No entries yet'}</h3><p>Log a workout, sport or weigh-in to see it here.</p>${button('log',icon('plus')+'Log entry','secondary',day)}</div>`}</article>`
}
function home(state) {
  const day=today(), d=state.draft, recent=entries(state).slice(0,3)
  const weights=[...state.weights].sort(newest)
  const editing=d?.editMinutes!==undefined
  return `<div class="page-head today"><div class="day-title"><h1>Today</h1><p>${stamp(day,{weekday:'long',month:'long',day:'numeric'})}</p></div>
    <div class="actions">${button('sport',icon('activity')+'Log sport')}${button('weight',icon('scale')+'Log weight')}</div></div>
    <div class="split">
      <article class="hero">
        ${d?`<div class="eyebrow">${editing?'Editing workout':'Workout in progress'}</div><h2 class="draft-title">${esc(d.name||'Workout')}</h2>`:'<h2>Ready to<br>train<span>?</span></h2>'}
        ${button('start',icon(d?'play':'plus',d?16:22)+(d?(editing?'Continue editing':'Resume workout'):'Start workout'),'primary')}
      </article>${week(state)}
    </div>
    <section><div class="row"><h2>Quick start</h2>${button('go','All routines'+icon('next',17),'link','routines')}</div>
      ${routines(allRoutines(state).slice(0,3))}</section>
    <section class="split">
      <article class="panel recent"><div class="row"><h2>Recent activity</h2>${button('go','View history'+icon('next',17),'link','history')}</div>
        ${recent.length?list(recent,state.unit):`<div class="quiet">${icon('history',29)}<div><h3>No activity yet</h3><p>Your latest workouts, sports and weigh-ins will appear here.</p></div></div>`}
      </article>
      <article class="panel body-weight"><div class="row"><h2>Body weight</h2>${tool('weight','plus','Log body weight','','round')}</div>
        ${weights.length?`<div class="row latest"><strong>${number(weights[0].weight)} <small>${state.unit}</small></strong><span>${stamp(weights[0].date)}</span></div>${weights.length>1?spark(weights):'<p>Add another weigh-in to see your trend.</p>'}`:`<div class="quiet">${icon('scale',29)}<div><h3>No weigh-ins yet</h3><p>Log your weight to see your trend.</p></div></div>`}
      </article>
    </section>`
}

export { nav, home, history, list, allRoutines, routinePage, starters }
