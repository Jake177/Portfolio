type Sample = { x: number; y: number; z: number; tone: number }
type Vec = [number, number, number]
type Surface = { weight: number; sample: (u: number, v: number) => Sample }
const tau = Math.PI * 2
const point = (x: number, y: number, z: number, tone: number): Sample => ({ x, y, z, tone })
const mix = (a: number, b: number, t: number) => a + (b - a) * t

// Weighted parametric surfaces keep fine ribs, window frames and truss members
// legible even when the touch renderer samples fewer points.
class Model {
  private readonly beamDensity: number
  constructor(beamDensity = 8) {
    this.beamDensity = beamDensity
  }
  surfaces: Surface[] = []
  surface(weight: number, sample: Surface['sample']) {
    this.surfaces.push({ weight, sample })
  }
  beam(a: Vec, b: Vec, radius = .005, tone = .22) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]
    const length = Math.hypot(dx, dy, dz)
    this.surface(length * radius * this.beamDensity, (u, v) => {
      const angle = v * tau
      return point(a[0] + dx * u + radius * Math.cos(angle), a[1] + dy * u + radius * Math.sin(angle),
        a[2] + dz * u + radius * Math.cos(angle), tone + .16 * Math.cos(angle))
    })
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, tone: number) {
    const sides = [-1, 1]
    for (const sign of sides) {
      this.surface(w * h, (u, v) => point(x + (u - .5) * w, y + v * h, z + sign * d / 2, tone))
      this.surface(d * h, (u, v) => point(x + sign * w / 2, y + v * h, z + (u - .5) * d, tone - .14))
      this.beam([x-w/2, y+h, z+sign*d/2], [x+w/2, y+h, z+sign*d/2], .003, tone - .18)
    }
    this.surface(w * d, (u, v) => point(x + (u - .5) * w, y + h, z + (v - .5) * d, tone + .29))
  }
}

function operaHouse() {
  const m = new Model()
  for (let i = 0; i < 4; i++)
    m.box(0, -.39 + i * .026, 0, 1.78 - i * .055, .023, .76 - i * .045, .25 + i * .035)

  function shell(heel: number, z: number, length: number, height: number, width: number) {
    const skin = (u: number, v: number) => {
      const side = 2 * v - 1
      const crown = 1 - Math.pow(Math.abs(side), 1.4)
      const rise = Math.sin(u * 1.48)
      return point(heel + length * (u * (.72 + .28 * crown) - .24 * Math.sin(Math.PI * u)), -.28 + height * rise * crown,
        z + width * side * Math.sin(u * 1.55), .80 - side * .13 + crown * .10)
    }
    m.surface(Math.abs(length) * height * 6, (u, v) => skin(u, Math.round(v * 43) / 43))
    // Radiating seams give the shell its scale and reveal its curvature.
    m.surface(height * .45, (u, v) => ({
      ...skin(u, Math.round(v * 16) / 16), tone: .29 + .18 * v,
    }))
    // Shaded glass recessed inside the open end, behind the porcelain ribs.
    m.surface(width * height, (u, v) => {
      const rim = skin(1, Math.round(v * 48) / 48)
      return point(rim.x - .035 * Math.sign(length) * (1 - u), mix(-.28, rim.y, u), rim.z, .07 + .15 * u)
    })
    m.surface(width * .48, (_, v) => ({ ...skin(1, v), tone: .97 }))
  }
  for (const [z, scale, shift] of [[-.145, 1, -.09], [.145, .77, .08]]) {
    shell(-.62 + shift, z, .32 * scale, .49 * scale, .145 * scale)
    shell(-.37 + shift, z, .40 * scale, .70 * scale, .17 * scale)
    shell(-.07 + shift, z, .46 * scale, .89 * scale, .17 * scale)
    shell(.58 + shift, z, -.25 * scale, .52 * scale, .15 * scale)
  }
  return m
}

function flindersStreet() {
  const m = new Model()
  // Reserve a share of the existing point budget for masonry and curved skins.
  // Contours still use length weights; faces use area weights.
  const faceDensity = 38
  function panel(a: Vec, b: Vec, c: Vec, tone: number) {
    const ab = b.map((value, i) => value - a[i])
    const ac = c.map((value, i) => value - a[i])
    const area = Math.hypot(ab[1]*ac[2]-ab[2]*ac[1], ab[2]*ac[0]-ab[0]*ac[2], ab[0]*ac[1]-ab[1]*ac[0])
    m.surface(area * faceDensity, (u, v) => point(a[0]+ab[0]*u+ac[0]*v,
      a[1]+ab[1]*u+ac[1]*v, a[2]+ab[2]*u+ac[2]*v, tone))
  }
  // Give every contour the same particle budget per unit of world-space length.
  function line(a: Vec, b: Vec, tone = .28) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    m.surface(length, u => point(mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u), tone))
  }
  function arc(x: number, y: number, z: number, r: number, sweep = Math.PI) {
    m.surface(r * sweep, u => point(x + r * Math.cos(u * sweep), y + r * Math.sin(u * sweep), z, .24))
  }
  const door = 0, front = .29, floor = -.44, spring = -.14
  // Sample the stone above the entrance arch, keeping the fanlight and clocks open.
  m.surface(.14 * faceDensity, (u, v) => {
    const x = (u - .5) * .62
    const bottom = spring + Math.sqrt(Math.max(0, .26 ** 2 - x*x))
    return point(door + x, mix(bottom, .22 - .07 * Math.abs(x)/.31, v), front-.008, .63)
  })
  // Projecting corner entrance, fronted by the bank of departure clocks.
  for (const r of [.239, .26]) {
    arc(door, spring, front, r)
    for (const sign of [-1, 1]) line([door + sign*r, floor, front], [door + sign*r, spring, front])
  }
  for (let i = 1; i < 10; i++) {
    const a = i * Math.PI / 10
    line([door, spring, front], [door + .237*Math.cos(a), spring + .237*Math.sin(a), front])
  }
  for (let i = -3; i <= 3; i++) {
    const x = door + i*.067, y = spring - .043
    arc(x, y, front+.012, .027, tau)
    line([x,y,front+.013], [x,y+.022,front+.013])
    line([x,y,front+.013], [x+.014*Math.sin(i+1),y+.014*Math.cos(i+1),front+.013])
  }
  for (const y of [spring, spring-.082, floor, floor-.023])
    line([door-.32,y,front], [door+.32,y,front])
  for (const sign of [-1,1]) {
    const x=door+sign*.315
    panel([x-.027,floor,front], [x+.027,floor,front], [x-.027,.17,front], .36)
    panel([x,floor,front], [x,floor,-.17], [x,.17,front], .68)
    for (const edge of [-.026,.026]) line([x+edge,floor,front], [x+edge,.17,front])
    for (let i=0;i<8;i++) line([x-.033,floor+i*.081,front], [x+.033,floor+i*.081,front])
    for (const y of [.15,.174]) line([x,y,front], [door,y+.078,front])
    line([x,.17,front],[x,.17,-.17])
    line([x,floor,front],[x,floor,-.17])
  }
  // The close view reveals the radial stone joints and recessed entrance doors.
  for (let i = 0; i <= 16; i++) {
    const angle = Math.PI * i / 16
    const edge = (r: number): Vec => [door + r*Math.cos(angle), spring + r*Math.sin(angle), front]
    line(edge(.239), edge(.26), .42)
  }
  const lintel = spring - .082
  panel([-.25,lintel,front-.045], [.25,lintel,front-.045], [-.25,spring,front-.045], .71)
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * .092
    for (const side of [-1, 1]) line([x+side*.040,floor,front-.038], [x+side*.040,lintel,front-.038])
    line([x-.040,lintel-.044,front-.038], [x+.040,lintel-.044,front-.038])
  }
  // The dome is drawn in individual meridians to keep their spacing predictable.
  const domeY=.21, domeZ=.015, r=.286, h=.241
  m.surface(tau*r*h * faceDensity, (u,v) => {
    const azimuth = tau*u
    const radius = r*Math.sqrt(1-v*v)
    return point(door+radius*Math.cos(azimuth), domeY+h*v, domeZ+radius*Math.sin(azimuth),
      .49 + .28*Math.cos(azimuth) + .12*v)
  })
  for(let i=0;i<20;i++) {
    const azimuth=tau*i/20
    m.surface(Math.PI*(r+h)/4, u=>{
      const elevation=u*Math.PI/2
      return point(door+r*Math.cos(elevation)*Math.cos(azimuth),domeY+h*Math.sin(elevation),
        domeZ+r*Math.cos(elevation)*Math.sin(azimuth),.30)
    })
  }
  for(const elevation of [0,.11,.70]) {
    const radius=r*Math.cos(elevation)
    m.surface(tau*radius,u=>point(door+radius*Math.cos(tau*u),domeY+h*Math.sin(elevation),domeZ+radius*Math.sin(tau*u),.36))
  }
  for(const sign of [-1,1]) {
    line([door+sign*.029,.453,domeZ],[door+sign*.029,.513,domeZ])
    line([door+sign*.040,.513,domeZ],[door,.559,domeZ])
  }
  line([door,.559,domeZ],[door,.622,domeZ])
  return m
}

export type Particle = { poses: Sample[]; size: number; phase: number }
const models = [operaHouse(), flindersStreet()]
// Match samples in small batches, keeping a stable prefix across device budgets.
// Sorting in spatial bands lets nearby pieces travel as a recognisable contour.
function spatialOrder(p: Sample) {
  return Math.floor((p.x + 1) * 9) * 64 + Math.floor((p.y + .5) * 12) * 2 + p.z
}

const weights = models.map(model => {
  let total = 0
  return model.surfaces.map(surface => (total += surface.weight))
})

function sampleModel(model: Model, weights: number[], rank: number, u: number, v: number) {
  const target = rank * weights[weights.length - 1]
  let low = 0, high = weights.length - 1
  while (low < high) {
    const middle = (low + high) >>> 1
    if (weights[middle] < target) low = middle + 1
    else high = middle
  }
  const before = low === 0 ? 0 : weights[low - 1]
  const along = model === models[1] ? (target - before) / model.surfaces[low].weight : u
  return model.surfaces[low].sample(along, v)
}

export function createParticles(count: number): Particle[] {
  const batchSize = 512
  const particles: Particle[] = []
  for (let base = 0; base < count; base += batchSize) {
    const clouds = models.map((model, m) => Array.from({ length: batchSize }, (_, j) => {
      const i = base + j + 1
      return sampleModel(model, weights[m], (i * .61803398875) % 1, (i * .41421356237) % 1, (i * .73205080757) % 1)
    }).sort((a, b) => spatialOrder(a) - spatialOrder(b)))
    for (let j = 0; j < batchSize && particles.length < count; j++) {
      const index = (j * 197) % batchSize
      const seed = base + j + 1
      particles.push({
        poses: clouds.map(cloud => cloud[index]),
        size: .55 + (seed * .61803398875 % 1) * 1.15,
        phase: (seed * .41421356237 % 1) * tau,
      })
    }
  }
  return particles
}
export function cameraPose(time: number, progress: number) {
  const t = Math.max(0, Math.min(1, (progress - .30) / .46))
  const blend = t * t * (3 - 2 * t)
  // Orbit around the facade so a long idle period still shows the landmark.
  const sway = Math.sin(time * .07 + progress * 1.4)
  const angle = mix(-.35 + .66 * sway, .09 * sway, blend)
  const pitch = mix(.284, -.30, blend)
  return { blend, pitchSin: Math.sin(pitch), pitchCos: Math.cos(pitch), arc: 4 * blend * (1 - blend), cos: Math.cos(angle), sin: Math.sin(angle) }
}

export function projectParticle(particle: Particle, time: number, scroll = 0, camera = cameraPose(time, scroll)) {
  const { cos, sin } = camera
  const [a, b] = particle.poses
  const blend = Math.max(0, Math.min(1, camera.blend * 1.35 - (a.x + 1) * .175))
  const arc = 4 * blend * (1 - blend)
  const x = mix(a.x, b.x * 1.34, blend)
  const drift = .015 * Math.sin(5 * x + time * .24)
  const y = mix(a.y, b.y, blend) + drift + arc * (.10 + .075 * Math.sin(particle.phase))
  const z = mix(a.z, b.z, blend) + arc * .12 * Math.cos(particle.phase)
  const depth = -x * sin + z * cos
  const viewDepth = depth * camera.pitchCos + y * camera.pitchSin
  const perspective = 1 / (1 - viewDepth * mix(.11, .40, camera.blend))
  return { x: (x * cos + z * sin) * perspective, y: (-y * camera.pitchCos + depth * camera.pitchSin) * perspective, z: viewDepth,
    tone: Math.max(0, Math.min(1, mix(a.tone, b.tone, blend) - depth * .11)) }
}

export function particleColor(shade: number) {
  const t = Math.max(0, Math.min(1, (shade + .85) / 1.7))
  return `rgb(${Math.round(67 + t * 66)}, ${Math.round(18 + t * 28)}, ${Math.round(52 + t * 42)})`
}
