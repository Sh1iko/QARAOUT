import {levels,modes} from './levels.ts'
import type {Difficulty} from './levels.ts'
import {Mission} from './mission.ts'
import {Sound} from './sound.ts'
import {View} from './view.ts'
import {Profile,skins} from './profile.ts'
import {MenuAtmosphere} from './atmosphere.ts'
import {language,setLanguage,t} from './i18n.ts'
import type {Label} from './i18n.ts'

const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const text=(id:string,s:string|number)=>{
  if(el(id).textContent!==String(s))el(id).textContent=String(s)
}
const icon=(name:string)=>'<svg><use href="#'+name+'"/></svg>'
const coins=(n:number)=>'<span class="coins">'+icon('coin')+n+'</span>'
const pad=(n:number)=>String(n).padStart(2,'0')
const button=(id:string,label:string,primary=false)=>'<button id="'+id+'" class="'+(primary?'primary':'alt')+'">'+label+'</button>'
const field=el<HTMLInputElement>('player')
const picker=el<HTMLSelectElement>('language')
const sound=new Sound()
const view=new View(el('world'),el('map'))
const atmosphere=new MenuAtmosphere(el('atmosphere'),view.cloud)
let mode:Difficulty=1, name='', muted=false
try{
  setLanguage(localStorage.getItem('qaraout.language'))
  name=(localStorage.getItem('qaraout.name')||'').slice(0,18)
  muted=localStorage.getItem('qaraout.muted')==='1'
  mode=([0,1,2].includes(Number(localStorage.getItem('qaraout.mode')??1))?Number(localStorage.getItem('qaraout.mode')??1):1) as Difficulty
}catch{}
let profile=new Profile(name)
let mission:Mission|null=null
let modal='',line=0,mapOpen=false,earned=0
const keys=new Set<string>()
const stick={x:0,y:0,sprint:false}
const pointer={x:0,y:0,last:-9999,sprint:false}
const world=el<HTMLCanvasElement>('world')
const click=(id:string,fn:()=>void)=>el(id).onclick=fn
function remember(key:string,value:string){try{localStorage.setItem('qaraout.'+key,value)}catch{}}
function translateScreen(){
  document.documentElement.lang=language
  document.title='QARAOUT — '+t('station')
  picker.value=language
  picker.setAttribute('aria-label',t('language'))
  field.placeholder=t('namePrompt')
  field.setCustomValidity('')
  world.setAttribute('aria-label',t('world'))
  el('radar').setAttribute('aria-label',t('openMap'))
  document.querySelectorAll<HTMLElement>('[data-label]').forEach(node=>{
    node.textContent=t(node.dataset.label as Label)
  })
  document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(b=>{
    b.querySelector('span')!.textContent=modes[Number(b.dataset.mode)].name
  })
  for(const [id,key] of [['audio','sound'],['screen','fullscreen'],['hold','pause']] as const){
    el(id).setAttribute('aria-label',t(key))
    el(id).title=t(key)+(id==='hold'?' (Esc)':'')
  }
  text('modeInfo',modes[mode].info)
  updateName()
}
picker.onchange=()=>{
  setLanguage(picker.value)
  remember('language',language)
  translateScreen()
}
function setMode(d:Difficulty){
  mode=d
  document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===String(mode))))
  text('modeInfo',modes[mode].info)
  remember('mode',String(mode))
}
function updateName(){
  const typed=field.value.trim()
  if(typed!==name){name=typed;profile=new Profile(name)}
  text('balance',profile.tokens)
  el('choose').hidden=profile.opened===0
  el('start').querySelector('span')!.textContent=profile.next?t('continue')+' · '+pad(profile.next+1):t('start')
}
function audio(){
  sound.setMuted(muted)
  el('audio').innerHTML=icon(muted?'mute':'sound')
  el('audio').setAttribute('aria-pressed',String(!muted))
  remember('muted',muted?'1':'0')
}
function clearKeys(){
  pointer.sprint=false
  keys.clear();pointer.last=-9999;stick.x=stick.y=0;stick.sprint=false
  el('stick').children[0].removeAttribute('style')
}
function hide(){
  modal=''
  el('veil').hidden=true
  el('menu').inert=el('game').inert=el('bar').inert=false
  clearKeys()
  if(document.activeElement instanceof HTMLElement)document.activeElement.blur()
}
function panel(kind:string,label:string,title:string,content:string){
  modal=kind;clearKeys()
  el('veil').dataset.modal=kind
  el('veil').hidden=false
  el('menu').inert=el('game').inert=el('bar').inert=true
  el('box').innerHTML='<div class="eyebrow">'+label+'</div>'+(title?'<h2>'+title+'</h2>':'')+content
  el('box').focus({preventScroll:true})
  el('box').scrollTop=0
}
function closePanel(){
  if(modal==='intro')return
  if(modal==='help'&&mission)pause()
  else if(modal==='caught'||modal==='won')menu()
  else if(modal==='shop'&&mission)victory()
  else hide()
}
function menu(){
  hide()
  mission=null
  el('game').hidden=el('hold').hidden=true
  el('menu').hidden=false
  updateName()
}
function about(){
  panel('about',t('station'),'QARAOUT',
    '<p>'+t('story')+'</p><p>'+t('saves')+'</p><hr>'+
    '<p>'+t('music')+' — <a target="_blank" rel="noopener" href="https://incompetech.com/music/royalty-free/index.html?Search=Search&isrc=USUAN1100783">Darkest Child · Kevin MacLeod</a> · <a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a><br>'+t('fonts')+' — Anton, Manrope, Noto Sans · OFL</p>'+button('back',t('back')))
  click('back',hide)
}
function help(){
  const controls=[
    ['WASD / ↑ ↓ ← →',t('walk')],[t('mouse'),t('aim')],[t('sprintKey'),t('sprintHelp')],
    ['E',t('interact')],['F',t('switchLight')],['Q',t('throwBeacon')],['B',t('replaceCell')],
    ['M',t('map')],['Esc',t('pause')],['Space / Enter',t('dialogue')]
  ]
  panel('help',t('guide'),t('controls'),
    controls.map(([k,v])=>'<div class="keys"><kbd>'+k+'</kbd><span>'+v+'</span></div>').join('')+
    '<p>'+t('tips')+'</p>'+button('back',t('ok'),true))
  click('back',closePanel)
}
function shop(){
  const supplies=[['cells',t('cell'),t('cellInfo'),10,profile.cells],['lures',t('beacon'),t('beaconInfo'),15,profile.lures]] as const
  const items=supplies.map(([key,title,note,cost,stock])=>'<button class="shoprow" data-buy="'+key+'" '+(profile.tokens<cost?'disabled':'')+'><span>'+icon(key==='cells'?'battery':'radio')+'</span><strong>'+title+' × '+stock+'<small>'+note+'</small></strong>'+coins(cost)+'</button>').join('')
  const jackets=skins.map((s,i)=>{
    const owned=profile.owned.includes(i),active=i===profile.skin
    return '<button class="shoprow" data-buy="'+i+'" '+(active||(!owned&&profile.tokens<s.price)?'disabled':'')+'><span style="background:'+s.color+'"></span><strong>'+s.name+'</strong>'+(active?t('selected'):owned?'<em>'+t('equip')+'</em>':coins(s.price))+'</button>'
  }).join('')
  panel('shop',t('gear'),t('shop')+' &nbsp;'+coins(profile.tokens),
    '<small>'+t('shopHint')+'</small>'+items+'<hr><small>'+t('jacket').toUpperCase()+'</small>'+jackets+button('back',t('back')))
  el('box').querySelectorAll<HTMLButtonElement>('[data-buy]').forEach(b=>b.onclick=()=>{
    const k=b.dataset.buy!
    const scroll=el('box').scrollTop
    if(profile.buy(k==='lures'||k==='cells'?k:Number(k))){
      sound.play('buy');shop();text('balance',profile.tokens);el('box').scrollTop=scroll
    }
  })
  click('back',closePanel)
}
function choose(){
  const rows=levels.map((l,i)=>'<button class="shoprow" id="level'+i+'" '+(i>profile.opened?'disabled':'')+'><em>'+pad(i+1)+'</em><strong>'+l.name+'</strong>'+(i>profile.opened?t('locked'):icon('arrow'))+'</button>').join('')
  panel('choose',t('station'),t('choose'),rows+button('back',t('back')))
  levels.forEach((_,i)=>click('level'+i,()=>begin(i)))
  click('back',hide)
}
function begin(index:number){
  remember('name',name)
  mission=new Mission(index,mode,e=>sound.play(e))
  line=0
  el('game').hidden=el('hold').hidden=false
  el('menu').hidden=true
  view.load(mission)
  draw(mission)
  intro()
}
function intro(){
  const m=mission!
  sound.play('radio')
  if(line===m.data.intro.length){
    hide()
    m.say(t(matchMedia('(pointer:coarse)').matches?'touchHint':'controlsHint'),5)
    return
  }
  const [speaker,speech]=m.data.intro[line]
  panel('intro',icon('radio')+'<span id="speaker"></span>','',
    '<p class="speech" id="speech"></p><button id="next"><small>'+pad(line+1)+' / '+pad(m.data.intro.length)+' &nbsp; · &nbsp; Space</small>'+
    t(line===m.data.intro.length-1?'begin':'next')+icon('arrow')+'</button>')
  text('speaker',speaker.replace('{name}',()=>name))
  text('speech',speech.replace('{name}',()=>name))
  line++
}
function pause(){
  if(!mission||mission.status!=='playing'||mapOpen)return
  panel('pause',t('sector')+' '+pad(mission.index+1),t('paused'),'<p id="brief"></p>'+button('resume',t('resume'),true)+button('manual',t('controls'))+button('exit',t('menu')))
  text('brief',mission.data.name+' · '+mission.instruction+' · '+mission.count+'/3')
  click('resume',hide);click('manual',help);click('exit',menu)
}
function caught(){
  const details=['easyRetry','normalRetry','hardRetry'] as const
  panel('caught',t('lost'),t('caught'),'<p>'+t(details[mode])+' '+t('evade')+'</p>'+button('retry',t('retry'),true)+button('exit',t('menu')))
  click('retry',()=>{mission!.retry();hide()});click('exit',menu)
}
function victory(){
  const m=mission!,end=m.index===levels.length-1
  const time=pad(Math.floor(m.elapsed/60))+':'+pad(Math.floor(m.elapsed%60))
  panel('won',t('sector')+' '+pad(m.index+1)+' / 03',t(end?'received':'completed'),
    '<p id="ending"></p><div class="keys">'+t('time')+' <b>'+time+'</b></div><div class="keys">'+t('log')+' <b>'+(m.log?t('found')+' · +15':t('missing'))+'</b></div>'+
    '<div class="keys">'+t('reward')+' '+coins(earned)+'</div><hr>'+button('advance',end?t('menu'):t('nextSector')+' '+icon('arrow'),true)+button('store',t('shop'))+(end?'':button('exit',t('menu'))))
  text('ending',name+(end?t('rescue'):t('airlock')+levels[m.index+1].name+'.'))
  click('advance',()=>end?menu():begin(m.index+1));click('store',shop)
  if(!end)click('exit',menu)
}
function toggleMap(){
  if(!mission||modal)return
  clearKeys();mapOpen=!mapOpen
  el('game').classList.toggle('expanded',mapOpen)
  el('legend').hidden=!mapOpen
  el('radar').setAttribute('aria-label',t(mapOpen?'closeMap':'openMap'))
}
function act(k:string){
  const m=mission
  if(!m||modal)return
  if(k==='KeyM'){toggleMap();return}
  if(mapOpen||m.status!=='playing')return
  if(k==='KeyE')m.interact()
  if(k==='KeyF')m.lampSwitch()
  if(k==='KeyB'){
    if(!profile.cells)m.say(t('noBattery'))
    else if(m.useBattery()){profile.cells--;profile.save()}
  }
  if(k==='KeyQ'){
    if(!profile.lures)m.say(t('noBeacon'))
    else if(m.lure()){profile.lures--;profile.save()}
  }
}
function draw(m:Mission){
  view.draw(m,skins[profile.skin].color)
  const px=(m.player.x-view.cam.x)/view.c.canvas.width,py=(m.player.y-view.cam.y)/view.c.canvas.height
  el('game').classList.toggle('east',px>.77&&py<.36)
  el('game').classList.toggle('north',px<.44&&py<.17)
  text('sector',pad(m.index+1)+' / 03   ·   '+m.data.name)
  text('task',m.instruction)
  text('count',m.count+' / 3')
  text('percent',m.lamp?Math.ceil(m.battery)+'%':t('off'))
  text('run',Math.ceil(m.stamina)+'%')
  el('power').style.width=m.battery+'%'
  el('energy').style.width=m.stamina+'%'
  text('lamp',t(m.lamp?'lamp':'lampOff'))
  text('cells',profile.cells);text('lures',profile.lures)
  const found=m.guards.some(g=>g.focus>.25)
  el('danger').hidden=!m.chase&&!found
  text('danger',t(m.chase?'chase':'watch').toUpperCase())
  el('message').hidden=m.noticeTime<=0
  text('message',m.notice)
  const near=m.nearby
  el('action').hidden=!near
  if(near&&el('action').dataset.text!==near.text){
    el('action').innerHTML='<kbd>E</kbd>'+near.text
    el('action').dataset.text=near.text
  }
}
field.value=name
field.oninput=()=>{field.setCustomValidity('');updateName()}
el<HTMLFormElement>('setup').onsubmit=e=>{
  e.preventDefault()
  updateName()
  if(!name){field.setCustomValidity(t('nameRequired'));field.reportValidity();return}
  begin(profile.next)
}
field.oninvalid=()=>field.setCustomValidity(t('nameRequired'))
document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(b=>b.onclick=()=>setMode(Number(b.dataset.mode) as Difficulty))
document.querySelectorAll<HTMLButtonElement>('[data-key]').forEach(b=>b.onclick=()=>act(b.dataset.key!))
click('helpBtn',help);click('aboutBtn',about);click('shopBtn',shop);click('choose',choose)
click('audio',()=>{muted=!muted;audio()})
click('screen',async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}
})
if(!document.fullscreenEnabled)el('screen').hidden=true
click('radar',toggleMap);click('hold',()=>mapOpen?toggleMap():pause())
click('action',()=>act('KeyE'))
el('veil').onclick=e=>{
  if(!el('veil').contains(e.target as Node))return
  if(modal==='intro'){intro();return}
  if(e.target===el('veil')&&['help','about','choose','shop'].includes(modal))closePanel()
}
window.addEventListener('pointerdown',()=>sound.unlock(),{capture:true})
window.addEventListener('keydown',e=>{
  if(!e.repeat)sound.unlock()
  if(modal==='intro'&&['Space','Enter','ControlLeft','ControlRight'].includes(e.code)){
    e.preventDefault();if(!e.repeat)intro();return
  }
  if(e.code==='Escape'){
    e.preventDefault()
    if(!e.repeat){
      if(modal)closePanel()
      else if(mapOpen)toggleMap()
      else if(mission)pause()
    }
    return
  }
  if(modal||!mission||e.ctrlKey||e.metaKey||e.altKey)return
  if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault()
  if(!e.repeat)act(e.code)
  if(!mapOpen)keys.add(e.code)
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('blur',()=>{clearKeys();if(!modal&&mission&&!mapOpen)pause()})
window.addEventListener('resize',()=>{if(mission){view.resize();draw(mission)}})
window.addEventListener('contextmenu',e=>{if(mission&&!modal)e.preventDefault()})
window.addEventListener('mousedown',e=>{
  if(e.button!==2||!mission||modal||mapOpen)return
  e.preventDefault()
  pointer.sprint=true
})
window.addEventListener('mouseup',e=>{if(e.button===2)pointer.sprint=false})
window.addEventListener('pointercancel',()=>{pointer.sprint=false})
world.onpointermove=e=>{
  if(e.pointerType!=='mouse'||mapOpen||modal)return
  if(!(e.buttons&2))pointer.sprint=false
  pointer.x=e.clientX;pointer.y=e.clientY;pointer.last=performance.now()
}
const joystick=el('stick')
function moveStick(e:PointerEvent){
  if(!joystick.hasPointerCapture(e.pointerId))return
  const r=joystick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
  const len=Math.hypot(x,y)
  stick.x=len>7?x/len:0;stick.y=len>7?y/len:0
  const scale=Math.min(1,36/(len||1))
  joystick.children[0].setAttribute('style','transform:translate('+x*scale+'px,'+y*scale+'px)')
}
joystick.onpointerdown=e=>{joystick.setPointerCapture(e.pointerId);moveStick(e)}
joystick.onpointermove=moveStick
joystick.onlostpointercapture=()=>{stick.x=stick.y=0;joystick.children[0].removeAttribute('style')}
el('sprint').onpointerdown=e=>{el('sprint').setPointerCapture(e.pointerId);stick.sprint=true}
el('sprint').onlostpointercapture=()=>stick.sprint=false
const held=(a:string,b:string)=>Number(keys.has(a)||keys.has(b))
let last=performance.now()
function frame(now:number){
  let dt=Math.max(0,Math.min(.1,(now-last)/1000))
  last=now
  const m=mission
  if(!m&&!modal)atmosphere.draw(now)
  if(m&&!modal&&!mapOpen){
    const input={x:held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')+stick.x,
      y:held('KeyS','ArrowDown')-held('KeyW','ArrowUp')+stick.y,
      run:pointer.sprint||stick.sprint||!!held('ShiftLeft','ShiftRight'),
      aim:now-pointer.last<1400?view.aim(pointer.x,pointer.y,m.player):undefined}
    while(dt>0){const d=Math.min(1/60,dt);m.update(d,input);dt-=d}
    draw(m)
    if(m.status==='caught')caught()
    if(m.status==='won'){
      earned=profile.complete(m.index,mode,m.log)
      victory()
    }
  }
  sound.update(!m?'menu':mapOpen||modal&&modal!=='intro'?'pause':m.chase?'chase':'game',!!modal,m?.proximity??0)
  requestAnimationFrame(frame)
}
audio();setMode(mode);translateScreen()
requestAnimationFrame(frame)
