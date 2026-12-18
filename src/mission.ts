import { levels, modes, center, dist, toward, angleDiff, TILE } from './levels.ts'
import type { Point, Difficulty } from './levels.ts'
import {tr} from './i18n.ts'

export type Effect = 'grate'|'step'|'power'|'alarm'|'caught'|'win'|'lure'|'lamp'
export type Input = {x:number, y:number, run:boolean, aim?:number}
type Guard = Point & {
  angle:number, route:Point[], next:number, state:'patrol'|'listen'|'hunt'|'search',
  target:Point, memory:number, scan:number, focus:number, routePath:Point[], repath:number
}
export type Terminal = Point & {index:number, on:boolean}
type Pickup = Point & {kind:'+'|'*', used:boolean}

export class Mission {
  index:number
  difficulty:Difficulty
  player = {x:0,y:0,angle:0,stride:0,moving:false}
  guards:Guard[]=[]
  terminals:Terminal[]=[]
  pickups:Pickup[]=[]
  grates:Point[]=[]
  door:Point={x:0,y:0}
  exit:Point={x:0,y:0}
  start:Point={x:0,y:0}
  checkpoint:Point={x:0,y:0}
  status:'playing'|'caught'|'won'='playing'
  battery=100
  lamp=true
  stamina=100
  winded=false
  elapsed=0
  grace=2
  log=false
  stepTimer=0
  noise: (Point & {ttl:number,radius:number})|null=null
  notice=''
  noticeTime=0
  decoy:(Point & {ttl:number})|null=null
  private onGrate=false
  private runNoise=0
  private emit:(e:Effect)=>void

  constructor(level:number,difficulty:Difficulty,emit:(e:Effect)=>void=()=>{}){
    this.index=level
    this.difficulty=difficulty
    this.emit=emit
    this.data.map.forEach((line,y)=>[...line].forEach((s,x)=>{
      const point=center(x,y)
      if(s==='P') this.start=point
      if(s==='X') this.exit=point
      if(s==='D') this.door=point
      if(s==='~') this.grates.push(point)
      if(s==='+'||s==='*') this.pickups.push({...point,kind:s,used:false})
      if('123'.includes(s)) this.terminals.push({...point,index:Number(s)-1,on:false})
      const id='abc'.indexOf(s)
      if(id>=0 && id<=difficulty){
        const route=[point,...this.data.routes[id].map(([col,row])=>center(col,row))]
        this.guards.push({...point,route,next:1,angle:toward(point,route[1]),state:'patrol',
          target:point,memory:0,scan:0,focus:0,routePath:[],repath:0})
      }
    }))
    this.terminals.sort((a,b)=>a.index-b.index)
    Object.assign(this.player,this.start)
    this.checkpoint=this.start
    this.player.angle=toward(this.player,this.goal)
  }
  get data(){return levels[this.index]}
  get mode(){return modes[this.difficulty]}
  get count(){return this.terminals.filter(t=>t.on).length}
  get doorOpen(){return this.count>=2}
  get chase(){return this.guards.some(g=>g.state==='hunt')}
  get proximity(){return Math.max(0,...this.guards.map(g=>1-dist(this.player,g)/300))}
  get goal():Point {
    const remaining=this.terminals.filter(t=>!t.on)
    if(!remaining.length) return this.exit
    if(this.index===0) remaining.sort((a,b)=>dist(a,this.player)-dist(b,this.player))
    return remaining[0]
  }
  get instruction(){
    if(this.count===3) return tr('Шлюзге жет','Доберись до шлюза','Reach the airlock')
    return this.index===0?this.data.mission:this.data.objective[this.count]
  }
  tile(x:number,y:number){return this.data.map[Math.floor(y/TILE)]?.[Math.floor(x/TILE)]??'#'}
  solid(x:number,y:number){
    const tile=this.tile(x,y)
    return tile==='#'||(tile==='D'&&!this.doorOpen)
  }
  clear(a:Point,b:Point,r=0){
    const n=Math.ceil(dist(a,b)/7)
    for(let i=0;i<=n;i++){
      const u=n?i/n:0
      const x=a.x+(b.x-a.x)*u, y=a.y+(b.y-a.y)*u
      if(r?!this.fits(x,y,r):this.solid(x,y))return false
    }
    return true
  }
  fits(x:number,y:number,r:number){
    return !this.solid(x-r,y-r)&&!this.solid(x+r,y-r)&&!this.solid(x-r,y+r)&&!this.solid(x+r,y+r)
  }
  path(a:Point,b:Point){
    const cols=this.data.map[0].length
    const key=(p:Point)=>Math.floor(p.y/TILE)*cols+Math.floor(p.x/TILE)
    const start=key(a), end=key(b), queue=[start]
    const prev=new Map([[start,start]])
    for(let i=0;i<queue.length&&!prev.has(end);i++){
      for(const k of [queue[i]+1,queue[i]-1,queue[i]+cols,queue[i]-cols]){
        if(prev.has(k)||this.solid((k%cols+.5)*TILE,(Math.floor(k/cols)+.5)*TILE))continue
        prev.set(k,queue[i])
        queue.push(k)
      }
    }
    if(!prev.has(end)) return []
    const result:Point[]=[]
    for(let k=end;k!==start;k=prev.get(k)!)result.push(center(k%cols,Math.floor(k/cols)))
    result.reverse()
    if(result.length&&!this.clear(a,result[0],10)) result.unshift(center(start%cols,Math.floor(start/cols)))
    result.push({...b})
    return result
  }
  say(message:string,seconds=3.5){this.notice=message;this.noticeTime=seconds}
  private near(p:Point){return dist(this.player,p)<49 && this.clear(this.player,p)}
  get nearby(){
    const terminal=this.terminals.find(v=>!v.on&&this.near(v))
    if(terminal)return {text:this.data.objective[terminal.index],terminal}
    if(this.near(this.exit))return {text:this.count===3
      ?tr('Шлюзден өт','Пройди через шлюз','Enter airlock')
      :tr('Шлюз жабық','Шлюз закрыт','Airlock locked')}
    return null
  }
  interact(){
    const action=this.nearby
    if(!action || this.status!=='playing')return
    const t=action.terminal
    if(!t){
      if(this.count===3){this.status='won';this.emit('win')}
      else this.say(tr('Алдымен тапсырманы аяқта.','Сначала выполни задание.','Complete the objective first.'))
      return
    }
    if(this.index!==0&&this.count!==t.index){
      this.say(tr('Алдымен орындау керек — ','Сначала — ','First — ')+this.instruction)
      return
    }
    t.on=true
    this.emit('power')
    this.checkpoint={x:t.x,y:t.y}
    this.say(this.data.reports[this.count-1],4)
    if(this.count===3)this.alert(t,Infinity,true)
  }
  lampSwitch(){
    if(this.battery<=0){this.say(tr('Қуат таусылды. Жасыл батареяны ізде.','Батарея разряжена. Найди зелёную батарею.','Battery empty. Look for a green battery.'));return}
    this.lamp=!this.lamp
    this.emit('lamp')
  }
  useBattery(){
    if(this.battery>95){this.say(tr('Қолшам толық қуатталған.','Фонарь полностью заряжен.','Flashlight fully charged.'));return false}
    this.battery=100;this.lamp=true
    this.say(tr('Қолшам қуаты қалпына келді.','Заряд фонаря восстановлен.','Flashlight recharged.'))
    this.emit('power')
    return true
  }
  lure(){
    let hit={x:this.player.x,y:this.player.y}
    const {x,y,angle}=this.player
    for(let i=9;i<235;i+=5){
      const p={x:x+Math.cos(angle)*i,y:y+Math.sin(angle)*i}
      if(!this.fits(p.x,p.y,10))break
      hit=p
    }
    if(dist(hit,this.player)<48){this.say(tr('Ашық дәлізге бұрыл.','Повернись к открытому проходу.','Face an open corridor.'));return false}
    this.decoy={...hit,ttl:5}
    this.emit('lure')
    this.alert(hit,500,true)
    this.say(tr('Маяк іске қосылды.','Маяк включён.','Beacon activated.'))
    return true
  }
  private alert(p:Point,radius:number,all=false){
    this.noise={x:p.x,y:p.y,ttl:.85,radius:Math.min(radius,200)}
    const guards=this.guards.filter(g=>g.state!=='hunt'&&dist(g,p)<radius).sort((a,b)=>dist(p,a)-dist(p,b))
    for(const g of all?guards:guards.slice(0,1)){
      g.state='listen';g.target={x:p.x,y:p.y};g.memory=7
      g.repath=0;g.scan=0
    }
  }
  retry(){
    const checkpoint=this.difficulty===0?this.checkpoint:this.start
    Object.assign(this.player,checkpoint)
    this.guards.forEach(g=>{
      Object.assign(g,g.route[0])
      g.state='patrol';g.focus=0;g.next=1;g.repath=0;g.memory=0;g.routePath=[]
    })
    if(this.difficulty===2){
      this.terminals.forEach(t=>t.on=false)
      this.pickups.forEach(t=>t.used=false)
      this.log=false
      this.elapsed=0
    }
    this.status='playing';this.grace=3;this.battery=100;this.stamina=100
    this.lamp=true;this.decoy=null;this.noise=null;this.winded=false
    this.noticeTime=0;this.runNoise=0;this.onGrate=false
  }
  private updateGuard(g:Guard,dt:number){
    const p=this.player
    const distance=dist(g,p)
    const visible=this.grace<=0&&distance<this.mode.range*(p.moving||this.lamp?1:.75)
      &&(distance<44||Math.abs(angleDiff(toward(g,p),g.angle))<(g.state==='hunt'?1.18:.55))
      &&this.clear(g,p)
    g.focus=Math.max(0,Math.min(1,g.focus+dt*(visible?3.7:-2.7)))
    if(visible && (g.focus>=1||g.state==='hunt')){
      if(g.state!=='hunt'){if(!this.chase)this.emit('alarm');g.repath=0}
      g.state='hunt';g.target={x:p.x,y:p.y};g.memory=this.mode.memory
    }
    if(distance<24&&this.grace<=0&&this.clear(g,p)){
      this.status='caught';this.emit('caught');return
    }
    g.memory-=dt
    if(g.state==='search'){
      g.angle+=dt*2.7
      if(g.memory<=0){g.state='patrol';g.repath=0}
      return
    }
    if(g.state==='patrol')g.target=g.route[g.next]
    if((dist(g,g.target)<7 || (g.state!=='patrol'&&g.memory<=0))&&!(g.state==='hunt'&&visible)){
      if(g.state==='patrol')g.next=(g.next+1)%g.route.length
      else {g.state='search';g.memory=1.3+this.difficulty*.75}
      g.repath=0
      return
    }
    g.repath-=dt
    if(g.repath<=0){
      g.routePath=this.clear(g,g.target,10)?[g.target]:this.path(g,g.target)
      g.repath=.21
    }
    while(g.routePath.length>1&&dist(g,g.routePath[0])<3)g.routePath.shift()
    const next=g.routePath[0]
    if(!next){g.next=(g.next+1)%g.route.length;g.state='patrol';return}
    const dir=toward(g,next)
    g.angle+=angleDiff(dir,g.angle)*Math.min(1,dt*10)
    const speed=g.state==='hunt'?this.mode.hunt:g.state==='listen'?this.mode.patrol*1.42:this.mode.patrol
    const travel=Math.min(dist(g,next),dt*speed)
    const x=g.x+Math.cos(dir)*travel,y=g.y+Math.sin(dir)*travel
    if(this.fits(x,y,9)){g.x=x;g.y=y}
    else g.repath=0
  }
  update(dt:number,input:Input){
    if(this.status!=='playing')return
    this.elapsed+=dt
    this.grace-=dt
    this.noticeTime-=dt
    this.runNoise-=dt
    if(this.noise&&(this.noise.ttl-=dt)<=0)this.noise=null
    if(this.decoy&&(this.decoy.ttl-=dt)<=0)this.decoy=null
    const p=this.player
    const mag=Math.hypot(input.x,input.y)
    const fast=!!mag&&input.run&&!this.winded
    this.stamina=Math.min(100,Math.max(0,this.stamina+dt*(fast?-19:16)))
    if(this.stamina<=0)this.winded=true
    if(this.stamina>28)this.winded=false
    p.moving=mag>0
    if(input.aim!==undefined)p.angle=input.aim
    else if(mag)p.angle=Math.atan2(input.y,input.x)
    if(mag){
      const speed=fast?171:98
      const x=p.x+input.x/mag*speed*dt, y=p.y+input.y/mag*speed*dt
      if(this.fits(x,p.y,11))p.x=x
      if(this.fits(p.x,y,11))p.y=y
      p.stride+=dt*(fast?15:9)
      this.stepTimer-=dt
      if(this.stepTimer<=0){this.emit('step');this.stepTimer=fast?.21:.36}
      if(fast&&this.difficulty>0&&this.runNoise<=0){
        this.alert(p,this.difficulty===2?190:133)
        this.runNoise=.52
      }
      const grate=this.tile(p.x,p.y)==='~'
      if(grate&&!this.onGrate){
        this.emit('grate')
        if(fast||this.difficulty>0){
          this.alert(p,fast?390:230)
          this.say(tr('Тор сықырлады. Тасалан!','Решётка скрипнула. Прячься!','The grate creaked. Hide!'),1.7)
        }
      }
      this.onGrate=grate
    }
    if(this.lamp){
      this.battery=Math.max(0,this.battery-dt*this.mode.charge)
      if(!this.battery){this.lamp=false;this.say(tr('Қолшам сөнді. Жасыл батареяны ал.','Фонарь погас. Подбери зелёную батарею.','Flashlight out. Pick up a green battery.'))}
    }
    for(const item of this.pickups){
      if(item.used||dist(item,p)>27)continue
      if(item.kind==='*'){
        this.log=true
        this.say(tr('Техник журналы табылды. Миссия соңында +15 жетон.','Журнал техника найден. В конце миссии +15 жетонов.','Technician’s log found. +15 tokens at mission end.'))
      }else{
        if(this.battery>95)continue
        this.battery=100;this.lamp=true
        this.say(tr('Батарея алынды. Қуат 100%.','Батарея подобрана. Заряд 100%.','Battery collected. Charge at 100%.'))
      }
      item.used=true;this.emit('power')
    }
    for(const g of this.guards){
      this.updateGuard(g,dt)
      if(this.status!=='playing')break
    }
  }
}
