type Sample = { x: number; y: number; z: number; tone: number }
type Vec = [number, number, number]
type Surface = { weight: number; sample: (u: number, v: number) => Sample }
const tau = Math.PI * 2
const point = (x: number, y: number, z: number, tone: number): Sample => ({ x, y, z, tone })
const mix = (a: number, b: number, t: number) => a + (b - a) * t

// Weighted parametric surfaces keep fine ribs, window frames and truss members
// legible even when the touch renderer samples fewer points.
class Model {
  surfaces: Surface[] = []
  surface(weight: number, sample: Surface['sample']) {
    this.surfaces.push({ weight, sample })
  }
  beam(a: Vec, b: Vec, radius = .005, tone = .22) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]
    const length = Math.hypot(dx, dy, dz)
    this.surface(length * radius * 8, (u, v) => {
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
  const floor = -.34
  m.box(0, floor - .04, 0, 1.73, .04, .57, .25)
  m.box(0, floor, -.04, 1.66, .36, .45, .42)
  for (const y of [-.31, -.17, -.025, .023]) m.box(0, y, -.034, 1.69, .014, .466, .64)
  for (let i = 0; i <= 19; i++) {
    const x = -.8125 + i * .085
    m.beam([x, -.31, .20], [x, .022, .20], .006, .75)
  }

  function arch(x: number, y: number, z: number, r: number, h: number) {
    m.surface(r * h * 6, (u, v) => {
      const angle = Math.PI * u
      return point(x + r * Math.cos(angle), y + v * (h + r * Math.sin(angle)), z, .10)
    })
    m.surface(r * .16, (u, v) => point(x + (r + .007 * v) * Math.cos(Math.PI * u),
      y + h + (r + .007 * v) * Math.sin(Math.PI * u), z + .005, .82))
    for (const s of [-1, 1]) m.beam([x + s * r, y, z], [x + s * r, y + h, z], .004, .75)
  }
  for (let i = 0; i < 19; i++) {
    const x = -.77 + i * .085
    for (const y of [-.30, -.145]) arch(x, y, .193, .027, .081)
  }
  const domeX = -.40
  m.box(domeX, floor, .1, .44, .48, .37, .47)
  arch(domeX, floor, .29, .146, .095)
  for (let i = -2; i <= 2; i++) {
    m.surface(.012, (u, v) => point(domeX + i * .045 + .018 * v * Math.cos(tau * u),
      -.095 + .018 * v * Math.sin(tau * u), .30, .94))
  }
  function dome(x: number, z: number, y: number, r: number, h: number) {
    m.surface(r * h * 6, (u, v) => {
      const a = Math.round(u * 104) / 104 * tau, b = v * Math.PI / 2
      const radius = r * Math.cos(b) * (1 + .035 * Math.cos(a * 16))
      return point(x + radius * Math.cos(a), y + h * Math.sin(b), z + radius * Math.sin(a),
        .37 + .26 * Math.cos(a) + .19 * Math.pow(Math.cos(a * 8), 12))
    })
    m.beam([x, y + h, z], [x, y + h + .09, z], .009, .22)
  }
  dome(domeX, .10, .14, .239, .29)
  m.box(domeX, .423, .10, .055, .05, .055, .60)
  dome(domeX, .10, .47, .046, .045)
  m.box(.67, .02, -.035, .14, .20, .16, .54)
  dome(.67, -.035, .22, .088, .11)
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
  return model.surfaces[low].sample(u, v)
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
  const angle = -.35 + .66 * Math.sin(time * .07 + progress * 1.4)
  return { blend, arc: 4 * blend * (1 - blend), cos: Math.cos(angle), sin: Math.sin(angle) }
}

export function projectParticle(particle: Particle, time: number, scroll = 0, camera = cameraPose(time, scroll)) {
  const { cos, sin } = camera
  const [a, b] = particle.poses
  const blend = Math.max(0, Math.min(1, camera.blend * 1.35 - (a.x + 1) * .175))
  const arc = 4 * blend * (1 - blend)
  const x = mix(a.x, b.x, blend)
  const drift = .015 * Math.sin(5 * x + time * .24)
  const y = mix(a.y, b.y, blend) + drift + arc * (.10 + .075 * Math.sin(particle.phase))
  const z = mix(a.z, b.z, blend) + arc * .12 * Math.cos(particle.phase)
  const depth = -x * sin + z * cos
  const perspective = 1 / (1 - depth * .11)
  return { x: (x * cos + z * sin) * perspective, y: (-y * .96 + depth * .28) * perspective, z: depth,
    tone: Math.max(0, Math.min(1, mix(a.tone, b.tone, blend) - depth * .11)) }
}

export function particleColor(shade: number) {
  const t = Math.max(0, Math.min(1, (shade + .85) / 1.7))
  return `rgb(${Math.round(67 + t * 66)}, ${Math.round(18 + t * 28)}, ${Math.round(52 + t * 42)})`
}
