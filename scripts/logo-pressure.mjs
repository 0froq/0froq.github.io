// Regenerate the froQ signature.
//
// Samples the hand-drawn path, gives every sample a nib width, and emits the
// polyline plus the stroke table. The component turns that into filled outlines,
// so the mark has continuous weight instead of one width per segment.
import { writeFileSync } from 'node:fs'

const OUT = 'app/utils/froqLogoSignature.ts'

// The signature as originally drawn, in the 204 x 134 viewBox.
const SOURCE =
  'M5.0344 62.0189C37.0344 65.5189 72.0346 23.019 66.5346 4.519C61.0346 -13.981 -31.8841 142.863 17.3252 129.862C66.5345 116.862 17.5344 56.4363 13.5344 50.9357C9.53444 45.4352 17.5344 55.0189 22.5344 57.0189C27.5344 59.0189 35.0344 61.519 45.5344 60.519C56.0344 59.519 66.5603 52.4357 68.5603 50.9357C70.5603 49.4357 54.5 64.8623 55 76.8623C55.5 88.8623 72.5 84.3623 80.5 78.3623C88.5 72.3623 109 48.3623 99 45.3623C89 42.3623 77.3252 75.8624 90.8252 81.8624C104.325 87.8623 131.5 64.8623 124 45.3623C116.5 25.8623 105 40 114 45C123 50 137 31 147 22.5C157 14 176.076 13.3623 182 30.3623C187.924 47.3623 177 71.5194 155.5 79.8623C134 88.2052 121.2 81.8623 120.325 78.3623C119.45 74.8623 158.825 73.3623 165.325 73.8623C171.825 74.3623 201 73.7057 201 85.8623'

// Pen model, in viewBox units (the mark is 204 x 134): a pointed nib swells on
// the way down and lifts to a hairline on the way up.
const BASE = 5.0
const THIN = 0.38
const SWELL = 0.66
const SWELL_POWER = 1.4
const TAPER = 0.05
const TAPER_FLOOR = 0.5
const CURVE_LIMIT = 3.0

// Sampling.
const STEP = 1.6
const SMOOTH = 7
const TURN_WINDOW = 4
const RDP_EPS = 0.08

// --- the letter, cut at its corners ---
// Boundaries are the corners of the mark (curvature peaks), so every entry below
// is one stroke of the handwriting, not an equal share of the path:
//   1  lead-in up to the top          5  f: the short crossbar, four tones
//   2  f: the long descender          6  r: the body
//   3  f: bottom loop                 7  join out of the r
//   4  f: climb to the crossing       8  join into the o
//   9-12 o                            13 join to the Q
//   14-16 Q                           16 the tail
// `gain` scales the nib width, `alpha` is the ink density of that stroke. Every
// tone is a plain fill-opacity, so nothing here can resolve to the wrong colour.
// Opacity the f crossbar reaches at its far end. The component ramps the ink
// from full to this value one sample at a time.
const DRY_TO = 0.45

const RUNS = [
  { from: 0, to: 0.103, gain: 0.85, alpha: 0.55 },
  { from: 0.103, to: 0.261, gain: 1, alpha: 1 },
  { from: 0.261, to: 0.305, gain: 0.8, alpha: 0.55 },
  { from: 0.305, to: 0.383, gain: 0.8, alpha: 0.55 },
  { from: 0.383, to: 0.45, gain: 1.15, alpha: 1, alphaTo: DRY_TO },
  { from: 0.45, to: 0.49, gain: 1.15, alpha: 1 },
  { from: 0.49, to: 0.513, gain: 0.8, alpha: 0.55 },
  { from: 0.513, to: 0.56, gain: 0.8, alpha: 0.55 },
  { from: 0.56, to: 0.606, gain: 1, alpha: 1 },
  { from: 0.606, to: 0.661, gain: 1, alpha: 1 },
  { from: 0.661, to: 0.692, gain: 1, alpha: 1 },
  { from: 0.692, to: 0.71, gain: 1, alpha: 1 },
  { from: 0.71, to: 0.755, gain: 0.8, alpha: 0.55 },
  { from: 0.755, to: 0.779, gain: 1.1, alpha: 1 },
  { from: 0.779, to: 0.906, gain: 1.1, alpha: 1 },
  { from: 0.906, to: 1.01, gain: 1, alpha: 1 },
]

// The gain changes at each corner over a short smoothstep, so the weight is
// continuous while still turning sharply where the stroke turns.
const TRANSITION = 0.008

// --- parse the M/C source path ---
const tokens = SOURCE.match(/[MC]|-?\d*\.?\d+(?:e-?\d+)?/gi) ?? []
const curves = []
let cursor = { x: 0, y: 0 }
for (let i = 0; i < tokens.length;) {
  const cmd = tokens[i]
  if (cmd === 'M') {
    cursor = { x: Number(tokens[i + 1]), y: Number(tokens[i + 2]) }
    i += 3
  } else if (cmd === 'C') {
    curves.push({
      from: cursor,
      c1: { x: Number(tokens[i + 1]), y: Number(tokens[i + 2]) },
      c2: { x: Number(tokens[i + 3]), y: Number(tokens[i + 4]) },
      to: { x: Number(tokens[i + 5]), y: Number(tokens[i + 6]) },
    })
    cursor = curves.at(-1).to
    i += 7
  } else {
    throw new Error(`unsupported path command: ${cmd}`)
  }
}

function bezier(curve, t) {
  const u = 1 - t
  const a = u * u * u
  const b = 3 * u * u * t
  const c = 3 * u * t * t
  const e = t * t * t
  return {
    x: a * curve.from.x + b * curve.c1.x + c * curve.c2.x + e * curve.to.x,
    y: a * curve.from.y + b * curve.c1.y + c * curve.c2.y + e * curve.to.y,
  }
}

// --- sample each cubic by approximate arc length ---
const points = []
for (const curve of curves) {
  const chord =
    Math.hypot(curve.c1.x - curve.from.x, curve.c1.y - curve.from.y) +
    Math.hypot(curve.c2.x - curve.c1.x, curve.c2.y - curve.c1.y) +
    Math.hypot(curve.to.x - curve.c2.x, curve.to.y - curve.c2.y)
  const steps = Math.max(6, Math.ceil(chord / STEP))
  for (let i = points.length ? 1 : 0; i <= steps; i++) points.push(bezier(curve, i / steps))
}

// --- tangents from neighbour differences ---
const tangents = points.map((_, i) => {
  const a = points[Math.max(0, i - 1)]
  const b = points[Math.min(points.length - 1, i + 1)]
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.hypot(dx, dy) || 1
  return { x: dx / len, y: dy / len }
})

function turn(a, b) {
  let delta = Math.atan2(b.y, b.x) - Math.atan2(a.y, a.x)
  while (delta > Math.PI) delta -= 2 * Math.PI
  while (delta < -Math.PI) delta += 2 * Math.PI
  return delta
}

// --- local turn radius, so a tight loop cannot carry more ink than it allows ---
const radius = points.map((_, i) => {
  const a = Math.max(0, i - TURN_WINDOW)
  const b = Math.min(points.length - 1, i + TURN_WINDOW)
  const delta = Math.abs(turn(tangents[a], tangents[b]))
  let arc = 0
  for (let k = a; k < b; k++)
    arc += Math.hypot(points[k + 1].x - points[k].x, points[k + 1].y - points[k].y)
  if (delta < 1e-3 || arc < 1e-3) return Infinity
  return arc / delta
})

// --- nib width ---
const raw = tangents.map(t => BASE * (THIN + SWELL * Math.max(0, t.y) ** SWELL_POWER))

function soften(input, window) {
  const half = window >> 1
  return input.map((_, i) => {
    let sum = 0
    let count = 0
    for (let k = i - half; k <= i + half; k++) {
      sum += input[Math.min(input.length - 1, Math.max(0, k))]
      count++
    }
    return sum / count
  })
}

const widths = soften(
  raw.map((w, i) => Math.min(w, radius[i] * CURVE_LIMIT)),
  SMOOTH,
)

// --- position along the signature ---
const travelledAt = []
{
  let walked = 0
  let total = 0
  for (let i = 1; i < points.length; i++)
    total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y)
  for (let i = 0; i < points.length; i++) {
    if (i > 0) walked += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y)
    travelledAt.push(walked / total)
  }
}

// --- corner gain, from the stroke table ---
function runAt(t) {
  return RUNS.find(run => t >= run.from && t < run.to) ?? RUNS.at(-1)
}

const gains = travelledAt.map(t => {
  const run = runAt(t)
  if (run.from === 0 || t - run.from >= TRANSITION) return run.gain
  const previous = runAt(run.from - 1e-6).gain
  const k = (t - run.from) / TRANSITION
  return previous + (run.gain - previous) * (k * k * (3 - 2 * k))
})

for (let i = 0; i < widths.length; i++) widths[i] *= gains[i]

// --- the pen lifts at both ends instead of stopping square ---
const last = points.length - 1
widths.forEach((w, i) => {
  const edge = Math.min(i, last - i) / last
  const taper = Math.min(1, edge / TAPER)
  widths[i] = w * (TAPER_FLOOR + (1 - TAPER_FLOOR) * taper)
})

// --- Ramer-Douglas-Peucker, keeps the emitted data small ---
function rdp(input, eps) {
  if (input.length < 3) return input
  const first = input[0]
  const end = input.at(-1)
  const dx = end.x - first.x
  const dy = end.y - first.y
  const len = Math.hypot(dx, dy) || 1
  let index = -1
  let max = 0
  for (let i = 1; i < input.length - 1; i++) {
    const p = input[i]
    const dist = Math.abs((p.x - first.x) * dy - (p.y - first.y) * dx) / len
    if (dist > max) {
      max = dist
      index = i
    }
  }
  if (max <= eps) return [first, end]
  return [...rdp(input.slice(0, index + 1), eps).slice(0, -1), ...rdp(input.slice(index), eps)]
}

const fmt = n => Math.round(n * 10) / 10

const keep = new Set([0, points.length - 1])
for (const p of rdp(points, RDP_EPS)) {
  let best = 0
  let bestDist = Infinity
  for (let i = 0; i < points.length; i++) {
    const dist = Math.hypot(points[i].x - p.x, points[i].y - p.y)
    if (dist < bestDist) {
      bestDist = dist
      best = i
    }
  }
  keep.add(best)
}

const samples = [...keep]
  .sort((a, b) => a - b)
  .map(i => [
    fmt(points[i].x),
    fmt(points[i].y),
    Math.round(widths[i] * 100) / 100,
    Math.round(travelledAt[i] * 1000) / 1000,
  ])

// Pack the numbers the way the formatter would, so regenerating never fights
// `pnpm check`.
const values = samples.flat().map(value => `${value},`)
const rows = []
let line = '  '
values.forEach(piece => {
  const candidate = line === '  ' ? line + piece : `${line} ${piece}`
  if (candidate.length > 100 && line !== '  ') {
    rows.push(line)
    line = `  ${piece}`
    return
  }
  line = candidate
})
if (line !== '  ') rows.push(line)

const runRows = RUNS.map(
  run =>
    `  { from: ${run.from}, to: ${Math.min(run.to, 1)}, alpha: ${run.alpha}` +
    `${run.alphaTo === undefined ? '' : `, alphaTo: ${run.alphaTo}`} },`,
)

writeFileSync(
  OUT,
  `// Generated by scripts/logo-pressure.mjs. Do not edit by hand.\n` +
    `//\n` +
    `// The froQ signature as one centreline with a nib width per vertex. Stride is 4:\n` +
    `// x, y, width, position along the signature (0-1). The width is continuous:\n` +
    `// the nib, the corner gain and the end taper are all folded in here.\n` +
    `//\n` +
    `// The component turns a run of these vertices into a filled outline, so the\n` +
    `// stroke has no width steps and no interior seams. Runs are painted in pen\n` +
    `// order, which is what decides a crossing.\n` +
    `export const FROQ_LOGO_VIEW = { width: 204, height: 134 } as const\n\n` +
    `export const FROQ_LOGO_SAMPLES: number[] = [\n${rows.join('\n')}\n]\n\n` +
    `/** One stroke of the handwriting: a start, an end, and its ink density. */\n` +
    `export interface FroqLogoRun {\n  from: number\n  to: number\n  /** ink density at the start of the stroke */\n  alpha: number\n  /** when present, the ink ramps to this value at the end of the stroke */\n  alphaTo?: number\n}\n\n` +
    `export const FROQ_LOGO_RUNS: FroqLogoRun[] = [\n${runRows.join('\n')}\n]\n`,
)
console.log(`samples ${samples.length}, runs ${RUNS.length}`)
