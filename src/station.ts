// Static scenery is rendered once per mission, at one world pixel per canvas pixel.
const TILE = 48
const materials = [
  { floor: [69, 87, 92], plate: '#26383f', edge: '#637d80', paint: '#d7a45b', pipe: '#9c5e38', lamp: '#ffe3a4', glow: '#ffb04e' },
  { floor: [75, 94, 95], plate: '#29393b', edge: '#748582', paint: '#dd7750', pipe: '#995037', lamp: '#ffe0c9', glow: '#ff6040' },
  { floor: [71, 83, 105], plate: '#292f41', edge: '#728196', paint: '#84cdd2', pipe: '#43658b', lamp: '#affbff', glow: '#538aff' },
]

const numerals = [
  '111101101101111', '010110010010111', '111001111100111', '111001111001111',
  '101101111001001', '111100111001111', '111100111101111', '111001001001001',
  '111101111101111', '111101111001111',
]

export function makeStation(map: string[], level: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = map[0].length * TILE
  canvas.height = map.length * TILE
  const ctx = canvas.getContext('2d', { alpha: false })!
  const theme = materials[level]
  const ink = '#09131c'
  const seam = '#111d26'
  const steel = '#445660'
  const mint = '#95d7ce'
  const lights: { x: number, y: number, color: string }[] = []

  // A restart should leave the exact same damage, marks and cable routes.
  let seed = 51 + level * 719
  function roll(count: number) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor((seed / 4294967296) * count)
  }
  const wall = (x: number, y: number) => (map[y]?.[x] ?? '#') === '#'

  function rect(x: number, y: number, width: number, height: number, color: string) {
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x), Math.round(y), width, height)
  }
  function line(x1: number, y1: number, x2: number, y2: number, color: string, size = 1) {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1))))
    for (let i = 0; i <= steps; i++) {
      rect(x1 + (x2 - x1) * i / steps, y1 + (y2 - y1) * i / steps, size, size, color)
    }
  }
  function oval(x: number, y: number, rx: number, ry: number, color: string) {
    for (let j = -ry; j <= ry; j++) {
      const dx = Math.round(rx * Math.sqrt(1 - (j / ry) ** 2))
      rect(x - dx, y + j, 2 * dx + 1, 1, color)
    }
  }
  function halo(x: number, y: number, r: number, color: string, alpha: number) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(1, color + '00')
    ctx.globalAlpha = alpha
    ctx.fillStyle = g
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
    ctx.globalAlpha = 1
  }
  function number(x: number, y: number, n: number, color: string, scale = 1) {
    for (const digit of String(n).padStart(2, '0')) {
      const mask = numerals[Number(digit)]
      for (let i = 0; i < mask.length; i++) {
        if (mask[i] === '1') rect(x + (i % 3) * scale, y + Math.floor(i / 3) * scale, scale, scale, color)
      }
      x += scale * 4
    }
  }
  function bolts(x: number, y: number, dx: number, dy: number) {
    for (const a of [x, x + dx]) for (const b of [y, y + dy]) {
      rect(a, b, 2, 2, '#0a111899')
      rect(a, b + 1, 1, 1, '#ccd8d755')
    }
  }
  function stripes(x: number, y: number, count: number) {
    for (let i = 0; i < count; i++) {
      const u = x + 7 * i
      for (let j = 0; j < 5; j++) rect(u + 4 - j, y + j, 4, 1, theme.paint + 'ad')
    }
  }

  function floor(x: number, y: number, col: number, row: number) {
    const tint = roll(8) - 4 + Math.floor(4 * Math.sin(col * 1.9 + row * .5))
    const color = theme.floor.map(channel => channel + tint)
    rect(x, y, TILE, TILE, 'rgb(' + color.join(',') + ')')
    const split = level === 1 ? 24 : TILE
    for (let i = 0; i < TILE; i += split) {
      for (let j = 0; j < TILE; j += split) {
        const a = x + i, b = y + j
        const joint = '#0c202955'
        if (level === 1 || col % 2 === 0 || wall(col - 1, row)) {
          rect(a, b, 1, split, joint)
          rect(a+1, b+1, 1, split-1, '#d2faff15')
        }
        rect(a, b, split, 1, joint)
        rect(a+1, b+1, split-1, 1, '#d2faff15')
        if (level !== 1 && roll(3) === 0) bolts(a+3, b+3, split-7, split-7)
      }
    }
    if (level === 2 && row % 3 === 1) {
      rect(x, y+3, TILE, 4, '#25344870')
      for (let u = x+1; u < x+TILE; u += 4) rect(u, y+3, 1, 3, '#adc1ce50')
    }
    for (let i = 0; i < 12; i++) {
      const a = x+roll(42), b = y+roll(48)
      rect(a, b, 1+roll(6), 1, roll(2) ? '#c1dcdf18' : '#04182727')
    }
    if (roll(level === 1 ? 5 : 14) === 0) {
      // Buckled floor plate.
      let a = x+roll(20), b = y+roll(16)
      for (let j = 0; j < 7; j++) {
        const end = a + roll(9)-2, bottom = b + roll(6)
        line(a, b+1, end, bottom+1, '#c2ced329')
        line(a, b, end, bottom, '#0b1b267d')
        if (j === 4) line(a, b, a+5, b-3, '#0d162144')
        a = end
        b = bottom
      }
    }
    if (roll(9) === 0) {
      const a = x+15+roll(14), b = y+21+roll(11)
      for (let i = 0; i < 8; i++) {
        oval(a+roll(24)-12, b+roll(12)-6, 3+roll(12), 2+roll(6), '#0a202c29')
      }
      for (let i = 0; i < 8; i++) {
        rect(a+roll(24)-12, b+roll(9)-4, 1+roll(7), 1, '#a1d2df36')
      }
    }
  }
  function floorEdge(x: number, y: number, col: number, row: number) {
    const above = wall(col, row-1), left = wall(col-1, row)
    if (above && !left && !wall(col+1, row) && roll(3) === 0) {
      stripes(x+3, y+5, 6)
      rect(x, y+11, TILE, 1, theme.paint + '81')
    }
    if (above && roll(5) === 0) {
      // Slack insulated cables lying on the floor, with a small cast shadow.
      const drop = 12 + roll(17)
      for (const offset of [0, 4]) {
        for (let xx = 0; xx < 37; xx++) {
          const a = x+4+xx+offset, b = y+Math.sin(xx*Math.PI/36)*(drop-offset)
          rect(a, b, 2, 5, '#10192169')
          rect(a, b, 2, 3, ink)
          rect(a, b, 1, 1, offset ? theme.pipe : '#66807f')
        }
      }
    }
    if (above || left) {
      for (let i = 0; i < 24; i++) {
        const depth = Math.floor(roll(19)*roll(18)/19)
        const a = x + (left ? depth : roll(47)), b = y + (above ? depth : roll(47))
        rect(a, b, 1+roll(3), 1+roll(3), roll(2) ? '#1b202a55' : '#142a3866')
      }
    }
    // Occlusion in corners, with a long soft shadow under south-facing walls.
    for (let i = 0; i < 12; i++) {
      if (above) rect(x, y, TILE, i+2, '#000b1514')
      if (left) rect(x, y, i+1, TILE, '#000b1510')
      if (wall(col+1,row)) rect(x+47-i, y, i+1, TILE, '#000b150d')
      if (wall(col,row+1)) rect(x, y+47-i, TILE, i+1, '#000b150a')
    }
  }
  function pipe(x: number, y: number, vertical: boolean, colored: boolean) {
    const draw = (t: number, d: number, len: number, thick: number, color: string) => {
      if (vertical) rect(x+d, y+t, thick, len, color)
      else rect(x+t, y+d, len, thick, color)
    }
    draw(0,-1,48,9,ink)
    draw(0,0,48,6,colored ? theme.pipe : steel)
    draw(0,1,48,1,colored ? theme.paint+'b0' : '#74868c')
    draw(0,4,48,2,'#0212216e')
    draw(14,-2,5,10,ink)
    draw(14,-2,4,8,theme.edge)
    draw(15,-2,1,8,steel)
    draw(14,-1,4,2,'#dde4df63')
  }

  function vent(x: number, y: number, width: number, height: number) {
    rect(x-1,y-1,width+2,height+3,ink)
    rect(x,y,width,height,theme.plate)
    for (let j=1; j<height-1; j+=3) {
      rect(x+1,y+j,width-2,2,ink)
      rect(x+1,y+j+2,width-2,1,theme.edge+'73')
    }
  }

  function valve(x: number, y: number) {
    oval(x,y+3,10,9,ink)
    oval(x,y,10,9,theme.edge)
    oval(x,y,9,8,seam)
    oval(x,y,8,7,ink)
    for (let i=0; i<7; i++) {
      const angle=i*Math.PI*2/7
      line(x,y,x+Math.cos(angle)*6,y+Math.sin(angle)*5,steel,2)
    }
    oval(x,y,3,3,theme.plate)
    oval(x,y,2,2,theme.edge)
    rect(x,y,1,1,ink)
  }

  function wallFace(x: number, y: number, col: number, row: number) {
    rect(x,y,TILE,TILE,ink)
    const south = !wall(col,row+1), north = !wall(col,row-1)
    const west = !wall(col-1,row), east = !wall(col+1,row)
    const cap = south ? 25 : 48
    rect(x+1,y+1,47,cap-1,theme.plate)
    rect(x+1,y+1,46,1,north ? theme.edge : '#485660')
    rect(x+1,y+2,1,cap-2,west ? theme.edge : '#46545b')
    rect(x+3,y+4,42,cap-7,'#0715214e')
    if (north) rect(x+1,y+1,46,3,theme.edge)
    if (east) rect(x+45,y,3,cap,steel)
    const vertical = (west || east) && !south && !north
    if (vertical) {
      pipe(x+12,y,true,true)
      pipe(x+27,y,true,false)
      if (row % 3 === 0) valve(x+22,y+24)
    } else {
      const style = roll(9)
      if (style < 4) {
        pipe(x,y+6,false,true)
        pipe(x,y+16,false,false)
        if (style === 0) valve(x+30,y+12)
      } else if (style < 6) {
        vent(x+7,y+6,31,13)
        rect(x+22,y+6,2,14,steel)
      } else {
        rect(x+5,y+4,37,16,steel)
        rect(x+6,y+5,35,14,theme.plate)
        bolts(x+7,y+6,30,10)
        if (style === 6) number(x+16,y+7,level+1,'#9fadb296',2)
        else stripes(x+11,y+9,3)
      }
      if (!south) {
        if (level === 2) vent(x+6,y+28,35,14)
        else {
          rect(x+3,y+25,42,21,seam)
          pipe(x,y+32,false,true)
          if (roll(2)) valve(x+22,y+35)
        }
      }
    }
    if (!south) return
    rect(x,y+23,TILE,2,ink)
    rect(x,y+25,TILE,1,theme.edge)
    rect(x,y+27,TILE,17,seam)
    rect(x+1,y+28,4,16,steel)
    rect(x+43,y+28,4,16,theme.plate)
    rect(x+1,y+44,46,1,steel)
    const style = roll(6)
    if (style < 2) {
      vent(x+9,y+29,29,12)
    } else if (style < 4) {
      for (let j=9;j<=37;j+=7) {
        rect(x+j,y+28,6,15,ink)
        rect(x+j,y+29,4,11,theme.plate)
        rect(x+j,y+30,1,7,theme.edge+'8e')
        rect(x+j+1,y+38,2,2,roll(4) ? '#121e29' : theme.paint)
      }
    } else {
      rect(x+8,y+28,30,14,ink)
      rect(x+9,y+29,14,12,theme.plate)
      rect(x+11,y+31,10,6,'#246060')
      for (let j=0; j<3; j++) rect(x+12,y+32+j*2,2+roll(6),1,mint+'be')
      for (let j=0; j<8; j++) rect(x+26+(j%4)*3,y+31+Math.floor(j/4)*4,2,2,roll(3) ? steel : theme.paint)
    }
    if ((col+row*3)%5 === 2 && !wall(col,row+2)) {
      const color = roll(4) ? theme.glow : '#62dadb'
      rect(x+8,y+24,31,6,ink)
      rect(x+10,y+25,27,3,color)
      rect(x+12,y+25,23,2,color === theme.glow ? theme.lamp : '#c5ffff')
      lights.push({x:x+23,y:y+27,color})
    }
  }

  function drum(cx: number, cy: number, rx: number, ry: number, height: number, stripe: string) {
    oval(cx,cy+height+3,rx+2,ry+1,ink)
    for (let x=-rx; x<=rx; x++) {
      const depth = Math.round(ry*Math.sqrt(1-(x/rx)**2))
      const y = cy+depth
      rect(cx+x,y,1,height,theme.plate)
      rect(cx+x,y+3,1,height-6,Math.abs(x)>rx*.85 ? seam : steel)
      rect(cx+x,y+5,1,2,stripe)
      if (x % 7 === 0) {
        rect(cx+x,y,1,height,ink)
        rect(cx+x+1,y+2,1,height-4,'#d7ffff45')
      }
    }
    oval(cx,cy,rx+1,ry+1,ink)
    oval(cx,cy-1,rx,ry,theme.edge)
    oval(cx,cy-3,rx-2,ry-1,theme.plate)
  }

  // An equipment bay occupies actual blocked cells, keeping its silhouette out of walkways.
  function equipment(x: number, y: number, id: number) {
    rect(x+3,y+2,90,72,ink)
    rect(x+5,y+4,86,67,theme.plate)
    for (const u of [x+6,x+75]) {
      vent(u,y+8,14,17)
      vent(u,y+43,14,19)
    }
    if (level === 0) {
      for (let i=0; i<8; i++) {
        const v = y+10+i*7
        rect(x+13,v,70,6,ink)
        rect(x+14,v,68,4,theme.pipe)
        rect(x+15,v,66,1,theme.paint)
      }
      drum(x+48,y+32,30,24,11,theme.pipe)
      oval(x+48,y+29,23,18,ink)
      for (let i=0;i<9;i++) {
        const a=i*2*Math.PI/9
        for (let j=0; j<7; j++) {
          line(x+48+Math.cos(a)*4,y+29+Math.sin(a)*4,
            x+48+Math.cos(a+j*.062)*20,y+29+Math.sin(a+j*.062)*16,
            j===0 ? theme.edge : steel,2)
        }
      }
      oval(x+49,y+30,8,6,seam)
      oval(x+49,y+29,6,5,theme.pipe)
      oval(x+49,y+28,4,3,theme.paint)
      if (id % 2 === 0) {
        for (let j=-1;j<=1;j++) {
          rect(x+47+j*10,y+10,3,40,ink)
          rect(x+47+j*10,y+10,1,40,theme.edge)
        }
      }
      rect(x+35,y+66,26,9,ink)
      number(x+44,y+68,id,theme.paint)
    } else if (level === 1) {
      for (const dx of [29,65]) {
        drum(x+dx,y+23,18,12,31,'#748077')
        oval(x+dx,y+20,13,8,ink)
        oval(x+dx,y+19,11,6,'#22565c')
        oval(x+dx,y+19,8,4,'#418e8b')
        line(x+dx-6,y+20,x+dx,y+16,'#afffff8f',2)
        for (let j=0;j<4;j++) {
          rect(x+dx-5,y+43+j*4,10,3,seam)
          rect(x+dx-4,y+44+j*4,8,2,j<3 ? mint : '#296573')
        }
      }
      pipe(x+24,y+62,false,false)
    } else if (id % 3 === 1) {
      // Round radar display, edged in blue glass.
      drum(x+48,y+34,29,24,12,'#4b949f')
      oval(x+48,y+31,24,20,ink)
      for (let r=22; r>3; r-=7) {
        oval(x+48,y+31,r,r-3,'#337385')
        oval(x+48,y+31,r-1,r-4,'#102c42')
      }
      line(x+25,y+31,x+71,y+31,'#45808d')
      line(x+48,y+12,x+48,y+50,'#45808d')
      for (let j=0; j<10; j++) line(x+48,y+31,x+65-j,y+21-j,'#296076')
      line(x+48,y+31,x+65,y+21,mint)
      rect(x+37,y+25,2,2,mint)
      rect(x+54,y+38,2,2,mint)
      halo(x+48,y+31,36,'#65dffd',.17)
    } else {
      for (const u of [x+9,x+49]) {
        rect(u,y+9,37,55,ink)
        rect(u+1,y+10,35,3,theme.edge)
        for (let i=0;i<7;i++) {
          rect(u+2,y+15+i*7,33,6,theme.plate)
          rect(u+4,y+17+i*7,13,2,seam)
          for (let j=0; j<4; j++) rect(u+21+j*3,y+17+i*7,2,1,roll(2) ? mint : '#437188')
        }
      }
      for(let i=0; i<3; i++) {
        line(x+20+i*3,y+7,x+30+i*3,y+32,ink,2)
        line(x+30+i*3,y+32,x+53+i*3,y+38,ink,2)
        line(x+53+i*3,y+38,x+59+i*3,y+63,ink,2)
      }
      number(x+41,y+66,id,theme.paint)
    }
    bolts(x+6,y+5,80,62)
    for (const u of [x+6,x+67]) stripes(u,y+65,3)
  }

  function reactor(x: number, y: number) {
    const cx=x+168, cy=y+84
    rect(x+3,y+3,330,163,ink)
    for (let i=0; i<7; i++) {
      rect(x+5+47*i,y+6,44,156,theme.plate)
      rect(x+6+47*i,y+7,42,2,steel)
      bolts(x+9+47*i,y+12,34,145)
    }
    for (const left of [x+4, x+188]) {
      for (let i=0;i<3;i++) {
        for (const y0 of [y+18,y+84,y+130]) {
          for (let j=0;j<3;j++) pipe(left+i*48,y0+j*11,false,j===1)
        }
      }
      for (const u of [left+5,left+89]) {
        vent(u,y+46,42,25)
        valve(u+21,y+58)
      }
    }
    for (const u of [x+45,x+269]) {
      rect(u,y+7,22,155,seam)
      for (let i=0; i<3; i++) pipe(u+7,y+10+i*48,true,false)
      valve(u+11,y+107)
      rect(u+1,y+33,20,45,ink)
      for (let i=0;i<4;i++) {
        rect(u+5,y+37+i*10,12,7,'#722b21')
        rect(u+6,y+38+i*10,10,4, i===3 ? '#c05736' : '#ff9e54')
      }
    }
    // Stack the foundation, pressure vessel and segmented outer locking ring.
    drum(cx,cy+15,99,51,12,theme.pipe)
    drum(cx,cy-5,87,49,29,'#fd8749')
    oval(cx,cy-9,82,47,ink)
    for (let i=0; i<24; i++) {
      const a=i*Math.PI/12
      const end=i===21 ? 54 : 79
      for (let r=55; r<=end; r++) {
        const metal=r<59 ? steel : r>76 ? theme.edge : i%4 ? theme.plate : '#475356'
        for (let j=0;j<16;j++) {
          const theta=a+j*.015
          rect(cx+Math.cos(theta)*r,cy-10+Math.sin(theta)*r*.565,2,2,metal)
        }
      }
      if(i===21) continue
      const u=cx+Math.cos(a+.11)*68, v=cy-10+Math.sin(a+.11)*38
      oval(u,v,3,2,seam)
      rect(u-1,v-2,3,2,theme.edge)
    }
    oval(cx,cy-10,54,30,seam)
    oval(cx,cy-10,50,27,'#923323')
    oval(cx,cy-8,48,25,'#f5642c')
    oval(cx,cy-6,44,22,'#45232a')
    for (let i=0;i<12;i++) {
      const a=i*Math.PI/6
      const rodX=cx+Math.cos(a)*34, rodY=cy-4+Math.sin(a)*14
      rect(rodX-3,rodY-6,7,10,'#a8432c')
      oval(rodX,rodY-6,3,2,'#ff9839')
      rect(rodX-1,rodY-7,3,2,'#ffeaab')
    }
    oval(cx,cy-11,22,14,'#922621')
    oval(cx,cy-10,20,12,'#f75625')
    oval(cx,cy-9,14,8,'#ffc462')
    oval(cx,cy-9,10,5,'#ffedbb')
    for (let i=0; i<27; i++) {
      const dx=roll(48), dy=roll(30)
      rect(cx+32+dx,cy-26-dy,2+roll(8),2+roll(3),roll(5) ? ink : '#ff622e')
    }
    for (let i=0; i<6; i++) {
      line(cx+31+i*2,cy-27,cx+42+i*2,cy-40,ink,2)
      line(cx+42+i*2,cy-40,cx+57+i*2,cy-43-i,ink,2)
    }
    line(cx+34,cy-28,cx+47,cy-45,'#ff8b44',2)
    line(cx+47,cy-45,cx+68,cy-50,'#f06131',1)
    rect(cx-42,y+150,84,16,seam)
    stripes(cx-39,y+155,4)
    stripes(cx+12,y+155,4)
    number(cx-7,y+153,level+1,theme.paint,2)
    ctx.globalCompositeOperation='lighter'
    halo(cx,cy-9,105,'#ff4e1a',.35)
    halo(cx,cy-9,40,'#fdab43',.35)
    halo(cx+48,cy-40,25,'#fe521a',.3)
    ctx.globalCompositeOperation='source-over'
  }

  function installMachinery() {
    // Fit the largest machines first. Adjacent floor tiles are never painted over.
    const occupied = new Set<number>()
    let id=1
    for (let y=1; y<map.length-2; y++) {
      for (let x=1; x<map[y].length-2; x++) {
        const canFit = (width: number, height: number) => {
          if(x+width>=map[y].length || y+height>=map.length) return false
          for(let j=0;j<height;j++) for(let i=0;i<width;i++) {
            if(!wall(x+i,y+j) || occupied.has((y+j)*map[0].length+x+i)) return false
          }
          return true
        }
        if (!canFit(2,2)) continue
        const core = level===1 && canFit(7,4)
        if (core) reactor(x*TILE,y*TILE)
        else equipment(x*TILE,y*TILE,id++)
        for (let j=0;j<(core?4:2);j++) for(let i=0;i<(core?7:2);i++) {
          occupied.add((y+j)*map[0].length+x+i)
        }
      }
    }
  }

  for (let row=0; row<map.length; row++) {
    for (let col=0; col<map[row].length; col++) {
      if (!wall(col,row)) floor(col*TILE,row*TILE,col,row)
    }
  }
  for (let row=0; row<map.length; row++) {
    for (let col=0; col<map[row].length; col++) {
      if (!wall(col,row)) floorEdge(col*TILE,row*TILE,col,row)
    }
  }
  for (let row=0; row<map.length; row++) {
    for (let col=0; col<map[row].length; col++) {
      if (wall(col,row)) wallFace(col*TILE,row*TILE,col,row)
    }
  }

  installMachinery()
  ctx.globalCompositeOperation = 'lighter'
  for (const light of lights) {
    halo(light.x,light.y,24,light.color,.33)
    halo(light.x,light.y+26,70,light.color,.17)
    for (let i=0; i<5; i++) rect(light.x-8+roll(10),light.y+24+roll(15),4+roll(10),1,light.color+'1e')
  }
  ctx.globalCompositeOperation = 'source-over'
  return canvas
}
