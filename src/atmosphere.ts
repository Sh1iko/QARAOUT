// The menu backdrop is 1672 × 941. All effects use the illustration's coordinates.
type Brush = CanvasRenderingContext2D
const tau=Math.PI*2
const wave=(t:number)=>.5+.5*Math.sin(t)
const cycle=(t:number)=>t-Math.floor(t)

function light(c:Brush,x:number,y:number,r:number,color:string,power:number){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(.38,color+'78');g.addColorStop(1,color+'00')
  c.globalAlpha=power
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}

// Soft edges let successive curls of vapour overlap as they expand and disperse.
function vapour(texture:HTMLCanvasElement,offset:number){
  const tile=document.createElement('canvas')
  tile.width=tile.height=144
  const c=tile.getContext('2d')!
  c.drawImage(texture,offset,110-offset,144,144,0,0,144,144)
  const g=c.createRadialGradient(72,72,0,72,72,72)
  g.addColorStop(0,'#fff');g.addColorStop(.42,'#ffffffb9');g.addColorStop(1,'#ffffff00')
  c.globalCompositeOperation='destination-in';c.fillStyle=g;c.fillRect(0,0,144,144)
  return tile
}

export class MenuAtmosphere{
  private c:Brush
  private clouds:HTMLCanvasElement[]
  private reduced=matchMedia('(prefers-reduced-motion: reduce)')
  private last=-100
  private time=0
  private vents=[
    // origin, horizontal flow, lift, initial width, lifetime, opacity
    [810,503,-312,125,98,10,.43],
    [858,620,-350,94,150,14,.33],
    [1034,563,355,134,120,12,.50],
    [1242,475,320,88,95,12,.34],
    [1674,612,-380,84,148,16,.30],
    [745,781,-305,78,172,15,.24],
    [1114,810,530,91,236,19,.20],
    [1342,288,-233,80,182,15,.15],
  ]
  // A gap in the drifting fog keeps it behind the technician and his torch.
  private behind=new Path2D('M0 0H1672V941H0Z M849 941 L846 846 860 724 849 736 840 757 817 749 807 723 813 680 815 633 802 620 805 559 827 510 841 438 902 397 921 363 906 326 913 291 946 273 994 281 1011 319 987 368 1020 401 1052 417 1089 532 1079 568 1119 598 1150 613 1155 638 1133 649 1085 642 1086 616 1042 593 1052 663 1042 724 1054 760 1009 941Z')
  constructor(canvas:HTMLCanvasElement,texture:HTMLCanvasElement){
    this.c=canvas.getContext('2d')!
    this.c.setTransform(canvas.width/1672,0,0,canvas.height/941,0,0)
    this.clouds=[0,38,74,110].map(offset=>vapour(texture,offset))
  }
  private fog(t:number){
    const c=this.c
    c.save()
    c.clip(this.behind,'evenodd')
    for(const [x,y,drift,rise,width,lifetime,opacity] of this.vents){
      for(let i=0;i<9;i++){
        const phase=i*2.41+x
        const u=cycle(t/lifetime+i/9+y/421)
        const spread=width*(.6+2.2*u)
        const px=x+drift*u+Math.sin(phase+u*7)*spread*.10
        const py=y-rise*u+Math.cos(phase+u*6)*spread*.11
        c.save()
        c.translate(px,py)
        c.scale(spread*1.38,spread*.72)
        c.rotate(Math.sin(phase)*1.6+u*(i%2?-1.3:1.5))
        c.globalAlpha=opacity*Math.sin(u*Math.PI)*(.76+.24*Math.cos(t*1.3+phase))
        c.drawImage(this.clouds[i%4],-.5,-.5,1,1)
        c.restore()
      }
    }
    c.restore()
  }
  private lighting(t:number){
    const c=this.c
    c.save()
    c.globalCompositeOperation='lighter'
    const fire=.16+.10*wave(t*2.19)+.08*wave(5.7*t+2)+.04*wave(t*9)
    light(c,757,386,100,'#ff7514',fire)
    light(c,1150,424,70,'#ff872b',fire*.7)
    light(c,869,80,43,'#ff8323',.16+.2*wave(t*1.9))
    light(c,1285,246,230,'#3fe2ff',.018+.047*wave(t*.9))
    light(c,1149,629,68,'#ffd781',.08+.1*wave(t*1.7))
    // A narrow sweep travels down the drone's existing searchlight.
    const scan=cycle(t/4.7+.11)
    const pulse=wave(t*2.5)**3
    light(c,1457,365,56,'#ff1911',.17+.52*pulse)
    c.fillStyle='#ff6955';c.globalAlpha=.16+.55*pulse;c.fillRect(1439,362,36,3)
    c.save()
    c.beginPath();c.moveTo(1464,377);c.lineTo(1672,547);c.lineTo(1518,553);c.closePath()
    c.clip()
    const sy=375+190*scan
    const g=c.createLinearGradient(0,sy-29,0,sy+12)
    g.addColorStop(0,'#fd483300');g.addColorStop(.69,'#ff3b2499');g.addColorStop(.70,'#ff9484');g.addColorStop(.76,'#ff64483d');g.addColorStop(1,'#ff372800')
    c.fillStyle=g;c.globalAlpha=.45*Math.sin(Math.PI*scan);c.fillRect(1460,sy-29,220,41)
    c.restore()
    // Reflections glimmer at different phases on the wet floor.
    for(const [x,y,length,color] of [[1566,564,103,'#ff3025'],[1431,586,88,'#ffb455'],[1360,773,159,'#ffb155'],[728,742,59,'#ff8c2e']] as const){
      c.fillStyle=color
      for(let i=0;i<18;i++){
        const f=wave(i*5.4+t*2.3+x)
        c.globalAlpha=(.08+.37*f)*wave(i*.9+t)**2
        const dx=17*Math.sin(i*9.18)+2*Math.sin(t*2.1+i)
        c.fillRect(x+dx-12*f,y+i*length/18,3+22*f,1+i%2)
      }
    }
    c.restore()
  }
  private dust(t:number){
    const c=this.c
    c.save()
    c.globalCompositeOperation='lighter'
    for(let i=0;i<94;i++){
      const u=cycle(i*.618+t/(8+i%13))
      const f=wave(i*39.15),sway=Math.sin(i+t*.79)
      const size=i%4===0?2.1:1.25
      c.globalAlpha=Math.sin(Math.PI*u)*(.18+.62*wave(i+t*1.8))
      if(i<29){
        const x=487+370*f-110*u+23*sway,y=905-530*u+90*Math.cos(i)
        c.fillStyle='#ffa042';c.fillRect(x,y,size,size*1.7)
        if(i%3===0)light(c,x,y,7,'#ff6c12',c.globalAlpha*.6)
      }else if(i<62){
        c.fillStyle='#d0faff'
        c.fillRect(1245+367*f-120*u+15*sway,32+480*u,size,size)
      }else{
        const x=1167+f*251,y=629+(u-.45)*f*193
        c.fillStyle='#ffe4a0';c.fillRect(x+8*sway,y,size,size)
      }
    }
    c.restore()
  }
  draw(now:number){
    if(this.reduced.matches||document.hidden||now-this.last<1000/31)return
    this.time+=Math.min((now-this.last)/1000,.08)
    this.last=now
    this.c.clearRect(0,0,1672,941)
    this.fog(this.time)
    this.lighting(this.time)
    this.dust(this.time)
  }
}
