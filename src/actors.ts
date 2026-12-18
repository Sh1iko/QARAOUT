type Brush = CanvasRenderingContext2D
type Point = [number, number]
type Palette = Record<string, string>

const edge = '#080e15'
const steel = '#647983'
const ink: Palette = {
  X: edge, D: '#14202c', G: '#324452', L: steel, W: '#cee4db',
  h: '#352629', m: '#60413a', s: '#a96248', f: '#e09663', p: '#ffcb8b',
  t: '#65ffd8', b: '#865a37',
}

// Lettered swatches make jacket changes independent of the face and harness.
const faces = [
  [
    '...XXX....',
    '.XXmmmXX..',
    'XmmhhhhmX.',
    'XhhhhhhhX.',
    'XhDhsmffX.',
    'XDGhfpffX.',
    'XLtsfmXfX.',
    '.XDsfffpX.',
    '..XmsffmX.',
    '..XssmsmX.',
    '..XfsXX...',
  ],
  [
    '...XXXX...',
    '.XXmmmmXX.',
    '.XmhhhmhX.',
    'XhhhhhhmhX',
    'XhDhsmmffX',
    'XDGsffppfX',
    'XLtsXffXmX',
    '.XDffspfX.',
    '..XsfpfmX.',
    '..XmsmsX..',
    '..XffssX..',
  ],
  [
    '...XXXX...',
    '.XXmmmmXX.',
    '.XmhhhmmX.',
    'XhhhhhhhhX',
    'XhshhhhhDX',
    'XhhDhDDDGL',
    'XhXGthhXDL',
    '.XDhhhhDX.',
    '..XhhmmX..',
    '..XmsmsX..',
    '..XsssXX..',
  ],
]

const coats = [
  [
    '..XXXXXXX....',
    '.XaaAArGGX...',
    'XGXDrrDaAAX..',
    'XGXaaAAXAAaX.',
    'XGXAAAAXWWrX.',
    'XDXGWWrXaaAX.',
    'XGXaaAAXAAaX.',
    'XDXaAAAXAarX.',
    'XDXaAGGGrrX..',
    '.XXrGDDrraX..',
    '..XraaaaarX..',
    '..XDGDGDGDX..',
    '..XXGLDbbDX..',
    '...XXXXXXX...',
  ],
  [
    '...XXXXXXX...',
    '..XaaDGrraX..',
    '.XAAaGXaAAAX.',
    'XrXAAaGAAAXrX',
    'XaXDWWGWWXDAX',
    '.XAGDaGAXAaX.',
    '.XAAaDGGAAaX.',
    '..XaAaGAAaX..',
    '..XrrGGarrX..',
    '..XaAaDAAaX..',
    '..XrraDrraX..',
    '..XbGGLDGbX..',
    '..XbXDGDGbX..',
    '...XXXXXXX...',
  ],
  [
    '...XXXXXXX...',
    '..XraaAaarX..',
    '.XAAXXXXXAAX.',
    'XaXGLLLLLGXaX',
    'XrXDGDDDGDXrX',
    '.XAXGGGGGXaX.',
    '.XrXGttDGXrX.',
    '..XXDGGLDXX..',
    '..XXGGGGGXX..',
    '..XrXXXXXrX..',
    '..XrraaaarX..',
    '..XbDDGGDbX..',
    '..XbGDGDGbX..',
    '...XXXXXXX...',
  ],
]

function sprite(ctx: Brush, x: number, y: number, rows: string[], palette: Palette) {
  for (let row = 0; row < rows.length; row++) {
    const pixels = rows[row]
    for (let i = 0; i < pixels.length;) {
      const swatch = pixels[i]
      let end = i + 1
      while (pixels[end] === swatch) end++
      if (swatch !== '.') {
        ctx.fillStyle = palette[swatch]
        ctx.fillRect(x + i, y + row, end - i, 1)
      }
      i = end
    }
  }
}

function disc(ctx: Brush, x: number, y: number, rx: number, ry: number, color: string) {
  ctx.fillStyle = color
  for (let i = -ry; i <= ry; i++) {
    const half = Math.round(Math.sqrt(1 - (i / (ry + .3)) ** 2) * rx)
    ctx.fillRect(x - half, y + i, 2 * half + 1, 1)
  }
}

// Square pixels on a straight line. This also draws the hinged limbs.
function bar(ctx: Brush, from: Point, to: Point, width: number, color: string) {
  const dx = to[0] - from[0], dy = to[1] - from[1]
  const steps = Math.max(1, Math.abs(dx), Math.abs(dy))
  const r = Math.floor(width / 2)
  ctx.fillStyle = color
  for (let i = 0; i <= steps; i++) {
    ctx.fillRect(from[0] - r + Math.round(i * dx / steps), from[1] - r + Math.round(i * dy / steps), width, width)
  }
}

function glow(ctx: Brush, x: number, y: number, size: number, color: string) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, size)
  light.addColorStop(0, color)
  light.addColorStop(1, color.slice(0, 7) + '00')
  ctx.fillStyle = light
  ctx.fillRect(x - size, y - size, size * 2, size * 2)
}

function tint(color: string, amount: number) {
  const base = parseInt(color.slice(1), 16)
  const channel = (shift: number) => Math.min(255, Math.round(((base >> shift) & 255) * amount))
  return `rgb(${channel(16)},${channel(8)},${channel(0)})`
}

export function drawTech(ctx: Brush, x: number, y: number, angle: number, stride: number, moving: boolean, color: string) {
  const side = Math.abs(Math.cos(angle)), down = Math.sin(angle)
  const view = down < -.42 ? 2 : down > .42 ? 1 : 0
  const coat = { ...ink, A: color, a: tint(color, .78), r: tint(color, .5) }
  const swing = moving ? Math.sin(stride) : .25
  const bob = moving ? Math.round(Math.abs(Math.cos(stride)) * 1.6) : 0

  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))
  ctx.scale(Math.cos(angle) < -.001 ? -1 : 1, 1)
  disc(ctx, 0, 17, 10, 3, '#02091270')
  disc(ctx, 0, 17, 6, 2, '#02081075')

  for (const leg of [-1, 1]) {
    const step = leg * swing
    const lift = moving ? Math.max(0, leg * Math.cos(stride)) : 0
    const hip: Point = [Math.round(leg * (2.5 - side)), 3 - bob]
    const knee: Point = [hip[0] + Math.round((3*step + 2*lift)*side), 10 + Math.round(step*down - 2*lift)]
    const ankle: Point = [hip[0] + Math.round((5*step - 2*lift)*side), 16 + Math.round(2*step*down - 3*lift)]
    const sole: Point = [ankle[0] + Math.round(2*side), ankle[1] + 1]
    bar(ctx, hip, knee, 6, edge)
    bar(ctx, knee, ankle, 5, edge)
    bar(ctx, hip, knee, 4, leg === 1 ? '#405463' : '#283844')
    bar(ctx, knee, ankle, 3, '#21313c')
    bar(ctx, knee, knee, 3, '#18232d')
    ctx.fillStyle = steel
    ctx.fillRect(knee[0]-1, knee[1]-1, 3, 1)
    bar(ctx, ankle, sole, 4, edge)
    bar(ctx, ankle, sole, 2, '#38414a')
  }
  ctx.translate(0, -bob)
  const left: Point = [-Math.round(6 - 3*side), -7]
  const elbow: Point = [left[0] - 1 + Math.round(2*swing*side), -1]
  const hand: Point = [elbow[0] + Math.round((1 + 3*swing) * side), 4 - Math.round(Math.abs(swing)*2)]
  bar(ctx, left, elbow, 6, edge)
  bar(ctx, elbow, hand, 5, edge)
  bar(ctx, left, elbow, 4, coat.a)
  bar(ctx, elbow, hand, 3, coat.r)
  bar(ctx, hand, hand, 4, ink.D)
  ctx.fillStyle = ink.W
  ctx.fillRect(left[0]-2, -5, 4, 1)

  const shoulder: Point = [Math.round(6 - 6*side), -7]
  const crook: Point = [Math.round(8 - 4*side), -3 + Math.round(4*down)]
  const grip: Point = [Math.round(6 + 4*side), -6 + Math.round(9*down)]
  const tip: Point = [grip[0] + Math.round(6*side), grip[1] + Math.round(6*down)]
  function torchArm() {
    bar(ctx, shoulder, crook, 6, edge)
    bar(ctx, crook, grip, 5, edge)
    bar(ctx, shoulder, crook, 4, coat.A)
    bar(ctx, crook, grip, 3, coat.a)
    ctx.fillStyle = ink.W
    ctx.fillRect(shoulder[0]-1, shoulder[1]+1, 3, 1)
    bar(ctx, grip, tip, 4, edge)
    bar(ctx, grip, tip, 2, steel)
    bar(ctx, grip, grip, 4, ink.D)
    bar(ctx, tip, tip, 3, '#ffe7a5')
    glow(ctx, tip[0], tip[1], 6, '#ffdd8970')
  }
  if (view === 2) torchArm()
  sprite(ctx, -6, -10, coats[view], coat)
  sprite(ctx, -5 + Math.round(side * 2), -19, faces[view], ink)
  if (view !== 2) torchArm()
  ctx.restore()
}

function rotor(ctx: Brush, x: number, y: number, spin: number, alert: boolean) {
  disc(ctx, x, y + 2, 6, 5, edge)
  disc(ctx, x, y, 6, 5, steel)
  disc(ctx, x, y, 5, 4, ink.D)
  disc(ctx, x, y, 4, 3, '#243843')
  for (let blade = 0; blade < 3; blade++) {
    const a = spin + blade * 2*Math.PI/3
    bar(ctx, [x,y], [x + Math.round(4*Math.cos(a)), y + Math.round(3*Math.sin(a))], 1, '#82959b')
  }
  bar(ctx, [x,y], [x,y], 3, edge)
  ctx.fillStyle = '#a8babc'
  ctx.fillRect(x-3, y-5, 6, 1)
  ctx.fillStyle = alert ? '#ff7546' : '#cc934c'
  ctx.fillRect(x-1, y+4, 3, 1)
}

export function drawDrone(ctx: Brush, x: number, y: number, angle: number, time: number, alert: boolean) {
  ctx.save()
  ctx.translate(Math.round(x),Math.round(y))
  disc(ctx, 0, 9, 15, 6, '#01091460')
  disc(ctx, 0, 9, 10, 4, '#01081075')
  ctx.translate(0, -2 + Math.round(1.2*Math.sin(time*3.8+x*.01)))

  const dx = Math.cos(angle), dy = Math.sin(angle)
  const point = (forward: number, side = 0): Point => [
    Math.round(dx*forward - dy*side), Math.round((dy*forward + dx*side)*.81),
  ]
  const spin = time*(alert ? 31 : 21)
  const far = dx > 0 ? -1 : 1
  const wing = (sign: number) => {
    const [rx, ry] = point(-1, 11 * sign)
    bar(ctx, point(0, sign*4), [rx,ry], 6, edge)
    bar(ctx, point(0, sign*4), [rx,ry], 4, '#40515e')
    rotor(ctx, rx, ry, spin*sign, alert)
  }
  wing(far)
  bar(ctx, point(-3), point(3), 13, edge)
  bar(ctx, point(-3), point(3), 11, '#475869')
  bar(ctx, point(-3), point(2), 9, '#273640')
  bar(ctx, point(-8,-3), point(-8,3), 4, edge)
  bar(ctx, point(-8,-2), point(-8,2), 3, ink.G)
  bar(ctx, point(-9,-2), point(-9,2), 1, '#859397')
  for (const side of [-1, 1]) {
    bar(ctx, point(-4,side*4), point(3,side*4), 3, '#86979b')
    bar(ctx, point(-2,side*4), point(0,side*4), 2, '#dda355')
  }
  for (const i of [-4,-2,0]) bar(ctx, point(i,-2), point(i,2), 1, '#0e171d')
  bar(ctx, point(-6,-2), point(-6,2), 1, '#f1bd6e')
  wing(-far)

  const [lx,ly] = point(8)
  disc(ctx, lx, ly, 5, 4, edge)
  disc(ctx, lx, ly-1, 4, 3, '#632528')
  glow(ctx, lx, ly, alert ? 15 : 11, alert ? '#ff3134da' : '#f6233170')
  bar(ctx, point(8,-2), point(8,2), 3, '#ff473b')
  bar(ctx, point(8,-1), point(8,1), 1, '#fff5bd')
  ctx.restore()
}
