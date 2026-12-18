import { drawTech, drawDrone } from './actors.ts'
import { makeStation } from './station.ts'
import { TILE } from './levels.ts'
import type { Point } from './levels.ts'
import type { Mission } from './mission.ts'
import {tr} from './i18n.ts'

type Ctx = CanvasRenderingContext2D
const tau = Math.PI*2
const clamp = (n:number,a:number,b:number)=>Math.max(a,Math.min(b,n))
const gold='#ffba52', mint='#53efd5'

function mist(){
  const c=document.createElement('canvas')
  c.width=c.height=256
  const ctx=c.getContext('2d')!, img=ctx.createImageData(256,256)
  const smooth=(v:number)=>v*v*(3-2*v)
  let seed=7
  const layers=[4,8,16,32,64,128].map(n=>{
    const vals=Array.from({length:n*n},()=> (seed=seed*16807%2147483647)/2147483647)
    const at=(x:number,y:number)=>vals[(y%n)*n+x%n]
    return (x:number,y:number)=>{
      x*=n/256;y*=n/256
      const i=Math.floor(x),j=Math.floor(y), tx=smooth(x-i),ty=smooth(y-j)
      return (at(i,j)*(1-tx)+at(i+1,j)*tx)*(1-ty)+(at(i,j+1)*(1-tx)+at(i+1,j+1)*tx)*ty
    }
  })
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    const n=layers.reduce((v,f,i)=>v+f(x,y)*.61**i,0)/2.43
    const a=clamp((n-.35)*2.3,0,1)
    const i=(y*256+x)*4
    img.data[i]=92+80*a;img.data[i+1]=150+63*a;img.data[i+2]=181+58*a
    img.data[i+3]=Math.round(30*a*a)*8
  }
  ctx.putImageData(img,0,0)
  return c
}
function glow(c:Ctx,x:number,y:number,r:number,color:string,strength=1){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,color+'00')
  c.save();c.globalAlpha=strength;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore()
}
function beam(c:Ctx,m:Mission,p:Point,angle:number,range:number,spread:number,red:boolean){
  c.save()
  c.beginPath();c.moveTo(p.x,p.y)
  for(let i=0;i<=92;i++){
    const a=angle+spread*(i/46-1),x=Math.cos(a),y=Math.sin(a)
    let r=4
    while(r<range&&!m.solid(p.x+x*r,p.y+y*r))r+=3
    c.lineTo(p.x+x*r,p.y+y*r)
  }
  c.closePath();c.clip()
  c.globalCompositeOperation='lighter'
  const g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,range)
  g.addColorStop(0,red?'#ff38267c':'#fff6d7b8')
  g.addColorStop(.56,red?'#f326194a':'#ffde924f')
  g.addColorStop(1,red?'#ff19031a':'#ffeebb00')
  c.fillStyle=g;c.fillRect(p.x-range,p.y-range,range*2,range*2)
  if(red){
    c.strokeStyle='#ff402361'
    for(const side of [-1,1]){
      const a=angle+spread*side
      c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x+Math.cos(a)*range,p.y+Math.sin(a)*range);c.stroke()
    }
  }
  c.restore()
}
function mark(c:Ctx,x:number,y:number,color:string,text:string){
  c.save();c.translate(Math.round(x),Math.round(y))
  c.rotate(Math.PI/4);c.fillStyle='#071017';c.fillRect(-8,-8,16,16)
  c.strokeStyle=color;c.lineWidth=1.5;c.strokeRect(-8,-8,16,16)
  c.rotate(-Math.PI/4)
  c.font="bold 11px sans-serif";c.textAlign='center';c.fillStyle=color;c.fillText(text,0,4);c.restore()
}

export class View{
  c:Ctx
  mini:Ctx
  scene!:HTMLCanvasElement
  cloud=mist()
  steam=document.createElement('canvas')
  cam={x:0,y:0}
  constructor(canvas:HTMLCanvasElement,map:HTMLCanvasElement){
    this.c=canvas.getContext('2d',{alpha:false})!
    this.mini=map.getContext('2d')!
    this.steam.width=this.steam.height=116
    const s=this.steam.getContext('2d')!
    s.drawImage(this.cloud,44,105,116,116,0,0,116,116)
    s.globalCompositeOperation='destination-in'
    glow(s,58,58,57,'#ffffff')
  }
  load(m:Mission){
    this.scene=makeStation(m.data.map,m.index)
    this.resize()
  }
  resize(){
    if(!this.scene)return
    const a=innerWidth/innerHeight
    const h=Math.min(this.scene.height,this.scene.width/a,Math.max(445,Math.min(670,815/a)))
    this.c.canvas.width=Math.round(h*a);this.c.canvas.height=Math.round(h)
    this.c.imageSmoothingEnabled=false
  }
  aim(x:number,y:number,p:Point){
    return Math.atan2(y*this.c.canvas.height/innerHeight+this.cam.y-p.y,x*this.c.canvas.width/innerWidth+this.cam.x-p.x)
  }
  fog(w:number,h:number,t:number,speed:number,opacity:number,offset:number){
    const c=this.c
    const x=Math.floor((t*speed+offset-this.cam.x)%w), y=Math.floor((Math.sin(t*.15)*18+offset-this.cam.y)%h)
    c.save();c.globalAlpha=opacity
    for(let i=x-w;i<c.canvas.width;i+=w)for(let j=y-h;j<c.canvas.height;j+=h)c.drawImage(this.cloud,i,j,w,h)
    c.restore()
  }
  draw(m:Mission,color:string){
    const c=this.c,w=c.canvas.width,h=c.canvas.height,p=m.player,t=m.elapsed,lab=m.index===1
    const x=this.cam.x=Math.round(clamp(p.x-w*.5,0,this.scene.width-w))
    const y=this.cam.y=Math.round(clamp(p.y-h*.5,0,this.scene.height-h))
    c.drawImage(this.scene,-x,-y)
    c.save();c.translate(-x,-y)
    const rect=(x:number,y:number,w:number,h:number,f:string)=>{c.fillStyle=f;c.fillRect(x,y,w,h)}
    const shadow=c.createRadialGradient(p.x,p.y,25,p.x,p.y,370)
    shadow.addColorStop(0,m.lamp?'#00091644':'#00091568')
    shadow.addColorStop(.56,'#000b1b87');shadow.addColorStop(1,'#000714ac')
    c.fillStyle=shadow;c.fillRect(x,y,w,h)
    c.save()
    c.globalCompositeOperation='lighter'
    for(let j=2;j<m.data.map.length;j+=4)for(let i=2+(j%3);i<m.data.map[0].length;i+=7){
      const a=i*TILE,b=j*TILE
      const warm=(i+j)%3===0
      glow(c,a,b,133,warm?'#ff8621':'#26adf7',.13)
      if(m.tile(a,b)!=='#')continue
      const f=warm?'#ff9637':'#51d8ff'
      const flicker=warm&&Math.sin(t*3.8+a)>.91
      if(!flicker){
        rect(a-7,b-2,15,2,f)
        glow(c,a,b,29,f,.65)
        glow(c,a,b,8,f,.84)
      }else for(let k=0;k<9;k++){
        const q=(t*1.7+k*.092)%1
        rect(a+Math.cos(k*2.7)*q*27,b+q*q*50,1,3,'#ffa73c')
      }
    }
    c.restore()
    for(const g of m.grates){
      rect(g.x-22,g.y-21,44,42,'#0b141a')
      for(let i=-19;i<22;i+=5)rect(g.x+i,g.y-19,2,38,'#616362')
      for(const s of [-1,1])for(let i=-21;i<22;i+=9)rect(g.x+i,g.y+s*19,5,2,'#e49a3d')
    }
    const d=m.door
    c.save();c.translate(d.x,d.y)
    if(m.tile(d.x,d.y-TILE)!=='#')c.rotate(Math.PI/2)
    for(const s of [-1,1]){
      if(!m.doorOpen){
        rect(-12,s===1?0:-24,24,24,'#0c171d')
        rect(-10,s===1?1:-23,20,22,'#445360')
        for(let i=0;i<4;i++)rect(-9,s*(i*5+4),17,2,'#243644')
        rect(-10,s*2,20,2,'#ff5434')
      }
      rect(-14,s*22-2,28,4,m.doorOpen?mint:'#ec5637')
    }
    c.restore()
    const pulse=.65+Math.sin(t*4)*.18
    const ex=m.exit,ec=m.count===3?mint:'#94a8b1'
    rect(ex.x-21,ex.y-20,42,40,'#111e27')
    for(const i of [-19,17])rect(ex.x+i,ex.y-18,2,36,ec)
    rect(ex.x-20,ex.y-20,40,2,ec)
    c.font='800 10px Manrope, sans-serif';c.textAlign='center';c.fillStyle=ec
    c.fillText(tr('ШЫҒУ','ВЫХОД','EXIT'),ex.x,ex.y+4,32)
    if(m.count===3)glow(c,ex.x,ex.y,64,mint,pulse*.55)
    for(const v of m.terminals){
      const f=v.on?mint:gold
      glow(c,v.x,v.y,64,f,v.on?.23:pulse*.52)
      rect(v.x-18,v.y-15,36,36,'#040c12');rect(v.x-17,v.y-16,34,29,'#627482')
      rect(v.x-16,v.y-14,32,25,'#24333f');rect(v.x-13,v.y-12,26,14,'#08131d')
      rect(v.x-11,v.y-10,22,9,f)
      for(let i=0;i<4;i++)rect(v.x-12+i*6,v.y+5,4,2,i===0?f:'#7b929f')
      for(const i of [-14,8])rect(v.x+i,v.y+14,6,3,f)
    }
    if(lab){
      c.save();c.globalCompositeOperation='lighter'
      glow(c,696,372,206,'#ff4822',.32+.12*Math.sin(3*t))
      c.restore()
    }
    for(const vent of m.grates){
      for(let i=0;i<6;i++){
        const u=(t*.29+i/6)%1,s=35+u*115
        c.save();c.globalAlpha=Math.sin(u*Math.PI)*(lab?.69:.45)
        c.drawImage(this.steam,vent.x+u*63-s/2,vent.y-u*58-s/2,s,s)
        c.restore()
      }
    }
    c.restore()
    this.fog(610,360,t,6,lab?.39:.22,50)
    this.fog(392,192,t,-9,lab?.31:.14,205)
    c.save();c.translate(-x,-y)
    for(const g of m.guards){
      beam(c,m,g,g.angle,m.mode.range,g.state==='hunt'?1.18:.55,true)
      glow(c,g.x,g.y,45,'#ff382c',.22)
    }
    if(m.lamp){
      glow(c,p.x,p.y,82,'#ffd597',.16)
      const origin={x:p.x+Math.cos(p.angle)*6,y:p.y-6+Math.sin(p.angle)*5}
      beam(c,m,origin,p.angle,238,.42,false)
      glow(c,origin.x+Math.cos(p.angle)*9,origin.y+Math.sin(p.angle)*9,20,'#fff2b7',.44)
    }else glow(c,p.x,p.y,48,'#89cfe8',.12)
    c.restore()
    this.fog(505,275,t,13,lab?.24:.14,383)
    c.save();c.translate(-x,-y)
    for(const v of m.terminals)if(!v.on)mark(c,v.x,v.y-30+2*Math.sin(t*3),m.index&&m.goal!==v?'#a4b5bc':gold,String(v.index+1))
    for(const item of m.pickups)if(!item.used){
      const {x,y,kind}=item,f=kind==='+'?mint:'#aabfff'
      glow(c,x,y,28,f,pulse*.43)
      rect(x-6,y-9,12,18,'#081923')
      if(kind==='+'){
        rect(x-2,y-11,4,2,f)
        for(let i=0;i<3;i++)rect(x-4,y-7+i*5,8,4,f)
      }else {
        rect(x-7,y-8,3,16,f)
        for(let i=0;i<3;i++)rect(x-1,y-5+i*4,6,1,f)
      }
    }
    if(m.noise || m.decoy){
      const s=m.decoy??m.noise!
      const radius=m.decoy?8+(t%1)*28:7+(1-s.ttl/.85)*37
      c.strokeStyle='#ffb46997';c.beginPath();c.arc(s.x,s.y,radius,0,tau);c.stroke()
      if(m.decoy)rect(s.x-4,s.y-4,8,8,gold)
    }
    drawTech(c,p.x,p.y,p.angle,p.stride,p.moving,color)
    for(const g of m.guards){
      drawDrone(c,g.x,g.y,g.angle,t,g.state==='hunt')
      if(g.state!=='patrol'||g.focus>.2)mark(c,g.x,g.y-33,g.state==='hunt'?'#ff614a':gold,g.state==='hunt'?'!':'?')
    }
    c.restore()
    const shade=c.createRadialGradient(w/2,h/2,h*.2,w/2,h/2,Math.hypot(w,h)*.52)
    shade.addColorStop(0,'#02111b00')
    shade.addColorStop(.75,m.chase?'#58040024':'#010c1733')
    shade.addColorStop(1,m.chase?'#a11f1cc0':'#000711c7')
    c.fillStyle=shade;c.fillRect(0,0,w,h)
    for(let i=0;i<64;i++){
      const u=((i*167+t*7+6*Math.sin(i+t*.7))%this.scene.width)-x
      const v=(i*103+t*(1+i%4))%this.scene.height-y
      rect(u,v,1,1,'#cbf4ff73')
    }
    this.map(m)
  }
  map(m:Mission){
    const c=this.mini,map=m.data.map,k=10,cols=map[0].length
    if(c.canvas.width!==cols*k||c.canvas.height!==map.length*k){c.canvas.width=cols*k;c.canvas.height=map.length*k}
    c.fillStyle='#09141c';c.fillRect(0,0,c.canvas.width,c.canvas.height)
    map.forEach((line,y)=>[...line].forEach((s,x)=>{
      if(s==='#')return
      c.fillStyle=s==='~'?'#956738':s==='D'&&!m.doorOpen?'#c64d37':'#344853'
      c.fillRect(x*k,y*k,k,k)
    }))
    const dot=(v:Point,s:number,f:string)=>{
      c.fillStyle=f;c.beginPath();c.arc(v.x*k/TILE,v.y*k/TILE,s,0,tau);c.fill()
    }
    const goal=m.goal
    dot(m.exit,5,m.count===3?mint:'#859ba8')
    for(const p of m.pickups)if(!p.used)dot(p,3,p.kind==='+'?mint:'#aabfff')
    for(const v of m.terminals)dot(v,5,v.on?'#143035':gold)
    c.strokeStyle='#ffe9b7';c.lineWidth=1.8;c.beginPath();c.arc(goal.x*k/TILE,goal.y*k/TILE,9+Math.sin(m.elapsed*4),0,tau);c.stroke()
    for(const g of m.guards){
      const a=g.angle
      const x=g.x*k/TILE,y=g.y*k/TILE
      c.fillStyle='#ee493f70';c.beginPath();c.moveTo(x,y);c.arc(x,y,23,a-.55,a+.55);c.fill()
      dot(g,5,'#ff5345')
    }
    const p=m.player
    c.save();c.translate(p.x*k/TILE,p.y*k/TILE);c.rotate(p.angle);c.fillStyle='#fff'
    c.strokeStyle='#192630';c.beginPath();c.moveTo(10,0);c.lineTo(-6,6);c.lineTo(-4,0);c.lineTo(-6,-6);c.closePath();c.fill();c.stroke();c.restore()
  }
}
