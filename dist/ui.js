const shapes = {
  plus:'M5 12h14M12 5v14', close:'m6 6 12 12M18 6 6 18', check:'m4 12 5 5L20 6', down:'m6 9 6 6 6-6', next:'m9 6 6 6-6 6', back:'m15 6-6 6 6 6',
  home:'M3 5a2 2 0 0 1 2-2h4v7H3zM15 3h4a2 2 0 0 1 2 2v5h-6zM3 15h6v6H5a2 2 0 0 1-2-2zM15 15h6v4a2 2 0 0 1-2 2h-4z',
  history:'M3 12a9 9 0 1 0 2.6-6.4L3 8m0-5v5h5m4-1v5l3 2',
  dumbbell:'M2 16l6 6M3 13l8 8M13 3l8 8M16 2l6 6M7 17 17 7M2 20l2-2M20 4l2-2',
  chart:'M4 20v-6m5 6V9m5 11V5m5 15V2',
  trending:'M2 18l7-7 4 4 9-10m-7 0h7v7',
  settings:'M10 2h4l.7 2.5 2.2 1.3 2.5-.7 2 3.5-1.9 1.9v3l1.9 1.9-2 3.5-2.5-.7-2.2 1.3L14 22h-4l-.7-2.5-2.2-1.3-2.5.7-2-3.5 1.9-1.9v-3L2.6 8.6l2-3.5 2.5.7 2.2-1.3zM15.3 12a3.3 3.3 0 1 1-6.6 0 3.3 3.3 0 1 1 6.6 0',
  scale:'M7 3h10q4 0 4 4v10q0 4-4 4H7q-4 0-4-4V7q0-4 4-4ZM7.5 8q4.5-3 9 0M12 12l1.5-3',
  activity:'M2 12h5l3-9 4 18 3-9h5',
  calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM8 3v4m8-4v4M3 10h18',
  timer:'M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0M10 2h4m-2 4V2m5.5 6.5L20 6m-8 8 2-4',
  time:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M12 7v5l3 2',
  target:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 12h.01',
  trophy:'M7 3h10v7a5 5 0 0 1-10 0zM7 5H3q0 7 4 7M17 5h4q0 7-4 7m-5 3v5m-5 1h10',
  edit:'M4 16 16 4q1.5-1.5 3 0l1 1q1.5 1.5 0 3L8 20l-5 1zM14 6l4 4',
  trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  copy:'M9 9h12v12H9zM15 5V3H3v12h2',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  upload:'M12 15V3M7 8l5-5 5 5M4 15v5h16v-5',
  layers:'m3 7 9-5 9 5-9 5zM3 12l9 5 9-5M3 17l9 5 9-5',
  bolt:'M14 2 4 14h7l-1 8 10-12h-7z',
  play:'M6 4.8c0-1 1-1.5 1.9-1l12 7.2a1.2 1.2 0 0 1 0 2l-12 7.2c-.9.5-1.9 0-1.9-1Z',
  weight:'M6 9h12l3 12H3zM15 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  book:'M6 3h14v18H6q-3 0-3-3V6q0-3 3-3zM3 18q0-3 3-3h14M8 8h7'
}
function icon(name,size=20) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${name==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="${name==='dumbbell' ? 2.3:1.85}" stroke-linecap="round" stroke-linejoin="round"><path d="${shapes[name]||''}"/></svg>`
}
function esc(value='') {
  return String(value).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
}
const button=(action,label,style='secondary',id='',attr='')=>`<button type="button" class="${style}" data-action="${action}" data-id="${esc(id)}" ${attr}>${label}</button>`
const tool=(action,ico,label,id='',cls='tool')=>button(action,icon(ico),cls,id,`aria-label="${esc(label)}" title="${esc(label)}"`)
const number=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:2})
const stamp=(day,format={month:'short',day:'numeric'})=>new Date(day+'T12:00:00').toLocaleDateString('en-US',format)
const duration=minutes=>minutes>=60?`${Math.floor(minutes/60)}h${minutes%60?' '+minutes%60+'m':''}`:`${minutes} min`
const clock=sec=>[...(sec>=3600?[Math.floor(sec/3600)]:[]),Math.floor(sec/60)%60,sec%60].map(n=>String(n).padStart(2,'0')).join(':')
const newest=(a,b)=>b.date.localeCompare(a.date)

export { icon, esc, button, tool, number, stamp, duration, clock, newest }
