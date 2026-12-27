import {
  seats,
  screenWidth as sw,
  screenHeight as sh,
  screenBase as base,
} from './seats.js'
const canvas = document.querySelector('canvas'),
  c = canvas.getContext('2d', { alpha: false })
const movie = document.getElementById('movie')
const mx = Math.round(100 * sw),
  my = Math.round(100 * sh)
movie.width = mx
movie.height = my
const mix = (a, b, t) => a + (b - a) * t

let w, h, ratio
const map = document.querySelector('#map')
export function resize() {
  const main = document.querySelector('main')
  w = main.clientWidth
  h = main.clientHeight
  if (document.body.classList.contains('view')) {
    // Cap raster work on large monitors. The projected film remains at native resolution.
    ratio = Math.min(1.6, devicePixelRatio, Math.sqrt(2200000 / (w * h)))
    if (
      canvas.width !== Math.round(w * ratio) ||
      canvas.height !== Math.round(h * ratio)
    ) {
      canvas.width = Math.round(w * ratio)
      canvas.height = Math.round(h * ratio)
    }
    c.setTransform(ratio, 0, 0, ratio, 0, 0)
    return
  }
  const phone = w <= 700
  const zoomed = map.classList.contains('large') && phone
  const pitch = Math.min(
    51,
    zoomed ? 42 : (w - 16) / 22.5,
    h * (phone ? 0.093 : 0.091),
  )
  const gap = Math.min(h * (phone ? 0.078 : 0.089), phone ? 49 : pitch * 1.02)
  const planWidth = Math.max(w, pitch * 22.4)
  const size = Math.min(pitch * (phone ? 0.89 : 0.775), gap * 0.81)
  const center = (h - (phone ? 37 : 0)) / 2 + Math.min(h * 0.076, 48)
  const y0 = center - gap * 3.89
  const screen = document.getElementById('screen')
  screen.style.width = Math.min(pitch * 14, w * 0.76) + 'px'
  screen.style.top = Math.max(1, (y0 - gap * 0.5) * 0.36 - 16) + 'px'
  map.style.setProperty('--num', Math.max(9, Math.min(15, size * 0.402)) + 'px')
  for (const s of seats) {
    const x = planWidth * 0.5 + (s.col - 8.5 + 1.19 * s.side) * pitch
    const y = y0 + gap * (s.row + (s.row >= 3 ? 0.77 : 0))
    s.map = { x, y, size, gap }
    Object.assign(s.element.style, {
      left: x + 'px',
      top: y + 'px',
      width: size + 'px',
      height: size + 'px',
    })
    if (s.label)
      Object.assign(s.label.style, {
        left: x + Math.sign(s.x) * pitch * 1.1 + 'px',
        top: y + 'px',
      })
  }
}
function gradient(x, y, a, b, stops) {
  const g = c.createLinearGradient(x, y, a, b)
  stops.forEach((v, i) => g.addColorStop(i / (stops.length - 1), v))
  return g
}
function halo(x, y, rx, ry, color) {
  if (rx <= 0 || ry <= 0) return
  c.save()
  c.translate(x, y)
  c.scale(rx, ry)
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  g.addColorStop(0, color)
  g.addColorStop(1, 'transparent')
  c.fillStyle = g
  c.fillRect(-1, -1, 2, 2)
  c.restore()
}
function path(points) {
  c.beginPath()
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
}
function panel(points, color) {
  path(points)
  c.closePath()
  c.fillStyle = color
  c.fill()
}
function line(points, color, width = 1) {
  path(points)
  c.lineWidth = width
  c.strokeStyle = color
  c.stroke()
}
// Perspective camera, with its optical axis aimed at the screen center.
// Calibrated focal length = physical eye distance expressed in CSS pixels.
function camera(s, look, lens) {
  const eye = s.y + 1.16,
    z = s.z - 0.14
  const yaw = Math.atan2(-s.x, z) + look.x
  const pitch = Math.atan2(base + sh / 2 - eye, Math.hypot(s.x, z)) + look.y
  const sy = Math.sin(yaw),
    cy = Math.cos(yaw),
    sp = Math.sin(pitch),
    cp = Math.cos(pitch)
  const focal = lens
    ? (w * lens.distance) / lens.width
    : Math.min(w * 0.54, h * 1.14)
  function project(x, y, depth) {
    const dx = x - s.x,
      dy = y - eye,
      dz = z - depth
    const forward = dx * sy + dz * cy
    const d = forward * cp + dy * sp
    const scale = focal / Math.max(0.025, d)
    return [
      w / 2 + (dx * cy - dz * sy) * scale,
      h / 2 - (dy * cp - forward * sp) * scale,
      d,
      scale,
    ]
  }
  // The flat screen has a constant depth gradient. Its homogeneous
  // coordinates form a single projective transform for the compositor.
  function projectFilm() {
    const point = (x, y) => {
      const dx = x - s.x,
        dy = y - eye
      const forward = dx * sy + z * cy
      const d = forward * cp + dy * sp
      return [
        w * 0.5 * d + focal * (dx * cy - z * sy),
        h * 0.5 * d - focal * (dy * cp - forward * sp),
        d,
      ]
    }
    const origin = point(-sw / 2, base + sh)
    const axis = (end, length) => [
      (end[0] - origin[0]) / length,
      (end[1] - origin[1]) / length,
      0,
      (end[2] - origin[2]) / length,
    ]
    const matrix = [
      ...axis(point(sw / 2, base + sh), mx),
      ...axis(point(-sw / 2, base), my),
      0,
      0,
      1,
      0,
      origin[0],
      origin[1],
      0,
      origin[2],
    ]
    movie.style.transform = 'matrix3d(' + matrix.join(',') + ')'
  }
  return { project, projectFilm }
}
export function measurements(s) {
  const z = s.z - 0.14,
    y = base + sh / 2 - s.y - 1.16
  const angle = Math.atan2(sw / 2 - s.x, z) + Math.atan2(sw / 2 + s.x, z)
  return [Math.hypot(s.x, z, y).toFixed(1), Math.round((angle * 180) / Math.PI)]
}
function room(P, s) {
  const center = P(0, base + sh / 2, 0)
  halo(center[0], center[1], center[3] * 15, center[3] * 9, '#324770')
  const quad = (points, color) =>
    panel(
      points.map((p) => P(...p)),
      color,
    )
  const strip = (a, b, color, width) => line([P(...a), P(...b)], color, width)
  const wall = 9.2,
    roof = 9.25
  quad(
    [
      [-wall, 0, 0],
      [wall, 0, 0],
      [wall, 0, 19],
      [-wall, 0, 19],
    ],
    '#0a0e1b',
  )
  quad(
    [
      [-wall, roof, 0],
      [wall, roof, 0],
      [wall, roof, 19],
      [-wall, roof, 19],
    ],
    '#080c17',
  )
  for (let z = 0.15; z < 18; z += 1.5) {
    strip([-wall, roof, z], [wall, roof, z], '#1a2031', 1.7)
    for (const x of [-7.8, -5, 5, 7.8]) {
      const [u, v, d, k] = P(x, roof, z)
      if (d < 0.3) continue
      halo(u, v, k * 0.62, k * 0.3, '#4369cc45')
      line(
        [
          [u - k * 0.08, v],
          [u + k * 0.08, v],
        ],
        '#9ebcff95',
        2,
      )
    }
  }
  for (const side of [-1, 1]) {
    const x = side * wall
    for (let z = 0; z < 20; z += 2) {
      const front = P(x, 4, z),
        back = P(x, 4, z + 2)
      if (front[2] < 0) continue
      const floor = Math.max(0, (z - 6) * 0.18)
      const shade = gradient(front[0], 0, back[0], 0, [
        '#0a0e1c',
        '#1b2540',
        '#0c1428',
        '#080e1a',
      ])
      quad(
        [
          [x, 0, z],
          [x, roof, z],
          [x, roof, z + 2],
          [x, 0, z + 2],
        ],
        shade,
      )
      for (let j = 0; j < 14; j++)
        strip([x, 0, z + j / 7], [x, roof, z + j / 7], '#05081550', 1.5)
      const lamp = P(x, 4.5, z + 0.42)
      halo(lamp[0], lamp[1], lamp[3] * 0.85, lamp[3] * 4.2, '#3e67ff66')
      strip(
        [x, 1.1 + floor, z + 0.42],
        [x, 8.3, z + 0.42],
        '#5b88e5',
        Math.min(9, lamp[3] * 0.032),
      )
      strip([x, 0.26 + floor, z], [x, 0.26 + floor, z + 2], '#5274c6', 1.25)
      if (z % 4 === 2) {
        quad(
          [
            [x, 5.4, z + 0.85],
            [x, 6.4, z + 0.85],
            [x, 6.4, z + 1.55],
            [x, 5.4, z + 1.55],
          ],
          '#02040b',
        )
        quad(
          [
            [x - side * 0.22, 5.45, z + 0.85],
            [x - side * 0.22, 6.39, z + 0.85],
            [x - side * 0.22, 6.39, z + 1.55],
            [x - side * 0.22, 5.45, z + 1.55],
          ],
          '#111520',
        )
      }
    }
    // Stage curtains and low guide lighting
    for (let i = 0; i < 22; i++) {
      const a = side * (7.15 + i * 0.095),
        b = a + side * 0.09
      const f = P(a, 4, 0),
        g = P(b, 4, 0)
      quad(
        [
          [a, 0, 0],
          [a, roof, 0],
          [b, roof, 0],
          [b, 0, 0],
        ],
        gradient(f[0], 0, g[0], 0, ['#070b17', '#1a243f', '#090d18']),
      )
    }
    for (let i = 0; i < s.row * 2; i++) {
      const r = seats[Math.floor(i / 2) * 18 + 4]
      const y = r.y + (i % 2) * 0.12,
        z = r.z - 0.61 + (i % 2) * 0.61
      strip([side * 3.77, y, z], [side * 4.41, y, z], '#89acff', 1.9)
    }
  }
  quad(
    [
      [-7.4, 0, 0.1],
      [7.4, 0, 0.1],
      [7.4, 0.43, 0.1],
      [-7.4, 0.43, 0.1],
    ],
    '#080c16',
  )
  strip([-7.4, 0.43, 0.1], [7.4, 0.43, 0.1], '#3959a6', 1.5)
  const glow = P(0, 0, 1)
  halo(glow[0], glow[1], glow[3] * 9, glow[3] * 1.7, '#4267ab59')
}
// Project the corners of each padded backrest at its real width, height
// and orientation. Nearby backs foreshorten as the viewer turns.
function seatBack(s, P, lit, moving) {
  const { x, y, z } = s
  const angle = x * 0.048
  const vertex = (side, top) => {
    const dx = side * 0.312,
      dy = top ? 1.095 : 0.29
    const q = P(
      x + dx * Math.cos(angle),
      y + dy,
      z - dx * Math.sin(angle) + (top ? 0.092 : 0),
    )
    return q
  }
  const a = vertex(-1, true),
    b = vertex(1, true),
    d = vertex(-1, false),
    e = vertex(1, false)
  const width = Math.hypot(b[0] - a[0], b[1] - a[1])
  if (
    Math.min(a[1], b[1]) > h ||
    Math.max(a[0], b[0], e[0], d[0]) < -width ||
    Math.min(a[0], b[0], e[0], d[0]) > w + width
  )
    return
  if (moving && width < 90 && b[0] > a[0]) {
    // At this size the piping is subpixel. Keep the projected outline
    // and lighting while dragging, then draw all the seams on release.
    c.beginPath()
    c.moveTo(d[0], d[1])
    c.lineTo(mix(a[0], d[0], 0.14), mix(a[1], d[1], 0.14))
    c.quadraticCurveTo(a[0], a[1], mix(a[0], b[0], 0.18), mix(a[1], b[1], 0.18))
    c.lineTo(mix(a[0], b[0], 0.82), mix(a[1], b[1], 0.82))
    c.quadraticCurveTo(b[0], b[1], mix(b[0], e[0], 0.14), mix(b[1], e[1], 0.14))
    c.lineTo(e[0], e[1])
    c.fillStyle = gradient(
      a[0],
      a[1] - width * 0.03,
      a[0],
      a[1] + width * 0.58,
      ['#647bae', '#253e6f', '#152647', '#0c1832', '#070c17'],
    )
    c.fill()
    c.strokeStyle = '#070c1c'
    c.lineWidth = 1
    c.stroke()
    return
  }
  const pt = (u, v, t) =>
    P(
      x + u * Math.cos(angle) + t * Math.sin(angle),
      y + v,
      z - u * Math.sin(angle) + t * Math.cos(angle),
    )
  const left = pt(-0.31, 0.47, -0.63),
    right = pt(0.31, 0.47, -0.63)
  const pad = pt(0, 0.47, 0)
  panel(
    [left, right, pt(0.31, 0.47, 0), pt(-0.31, 0.47, 0)],
    gradient(left[0], left[1], pad[0], pad[1], ['#19284b', '#060d1c']),
  )
  for (const side of [-1, 1]) {
    const u = side * 0.31
    const front = pt(u, 0.64, -0.57),
      arm = pt(u, 0.64, 0),
      tip = pt(u, 1.0, -0.08)
    const foot = pt(u, 0.12, 0)
    panel(
      [pt(u, 0.47, -0.63), pt(u, 0.32, -0.63), foot, pt(u, 0.45, 0)],
      '#0c1224',
    )
    panel([front, arm, foot, pt(u, 0.12, -0.28), pt(u, 0.53, -0.57)], '#080f20')
    panel(
      [
        front,
        pt(u + side * 0.052, 0.64, -0.57),
        pt(u + side * 0.052, 0.64, 0),
        arm,
      ],
      '#29395c',
    )
    const shoulder = pt(u, 1.02, 0.08),
      bottom = side < 0 ? d : e
    panel(
      [shoulder, tip, pt(u, 0.49, -0.19), bottom],
      gradient(tip[0], tip[1], foot[0], foot[1], [
        '#1c2c4f',
        '#0b142b',
        '#050916',
      ]),
    )
  }
  if (b[0] <= a[0]) return
  const back = (u, v) => [
    mix(mix(a[0], b[0], u), mix(d[0], e[0], u), v),
    mix(mix(a[1], b[1], u), mix(d[1], e[1], u), v),
  ]
  const edge = (inset) => {
    const f = inset
    c.beginPath()
    c.moveTo(...back(f, 0.96))
    c.lineTo(...back(f, 0.15 + f))
    c.quadraticCurveTo(...back(f, f), ...back(0.19 + f, f))
    c.quadraticCurveTo(...back(0.5, f - 0.035), ...back(0.81 - f, f))
    c.quadraticCurveTo(...back(1 - f, f), ...back(1 - f, 0.15 + f))
    c.lineTo(...back(1 - f, 0.96))
  }
  edge(0)
  c.fillStyle = gradient(
    a[0],
    a[1] - width * 0.03,
    b[0] * 0.014 + a[0] * 0.986,
    a[1] + width * 0.58,
    lit
      ? ['#809de1', '#365898', '#1c3262', '#0f1c3d', '#080e1c']
      : ['#7386b2', '#314370', '#162444', '#10182c', '#080b14'],
  )
  c.fill()
  c.lineWidth = Math.max(1, width * 0.005)
  c.strokeStyle = '#070c1c'
  c.stroke()
  const shade = gradient(a[0], a[1], b[0], b[1], [
    '#010418ca',
    '#00051215',
    '#08102600',
    '#050c1811',
    '#010618bb',
  ])
  c.fillStyle = shade
  // Reuse the backrest path for shading rather than clipping a full frame.
  c.fill()
  edge(0.052)
  c.strokeStyle = '#050917aa'
  c.lineWidth = width * 0.009
  c.stroke()
  edge(0.061)
  c.strokeStyle = '#a4c7ff44'
  c.lineWidth = width * 0.004
  c.stroke()
}
export function drawView(s, look, lens, moving = false) {
  c.fillStyle = '#050711'
  c.fillRect(0, 0, w, h)
  const { project: P, projectFilm } = camera(s, look, lens)
  room(P, s)
  if (document.body.classList.contains('dim')) {
    c.fillStyle = '#010513bf'
    c.fillRect(0, 0, w, h)
  }
  projectFilm()
  const visible = seats.filter(
    (seat) => seat.row < s.row && P(seat.x, seat.y + 1, seat.z)[2] > 0.08,
  )
  visible.sort(
    (a, b) =>
      Math.hypot(b.x - s.x, b.z - s.z) - Math.hypot(a.x - s.x, a.z - s.z),
  )
  for (const seat of visible) {
    seatBack(seat, P, !seat.booked, moving)
  }
}

// Keep a composited copy of the flat plan while moving into the preview.
export function snapshot(s) {
  const chart = document.querySelector('#chart')
  // One texture for the zoom avoids re-rasterizing 144 buttons as they grow.
  const layer = document.createElement('canvas')
  const box = chart.getBoundingClientRect()
  const scroll = map.scrollLeft
  const x = s.map.x - scroll,
    y = s.map.y
  const density = Math.min(devicePixelRatio, 1.5)
  layer.width = Math.round(box.width * density)
  layer.height = Math.round(box.height * density)
  layer.className = 'flying'
  layer.setAttribute('aria-hidden', 'true')
  Object.assign(layer.style, {
    top: box.y + 'px',
    height: box.height + 'px',
    transformOrigin: x + 'px ' + y + 'px',
  })
  const g = layer.getContext('2d', { alpha: false })
  g.scale(density, density)
  g.fillStyle = '#0d1017'
  g.fillRect(0, 0, box.width, box.height)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  const arc = document.getElementById('screen').getBoundingClientRect()
  const top = arc.top - box.top
  g.beginPath()
  g.moveTo(arc.left, top + arc.height * 0.4)
  g.quadraticCurveTo(
    box.width / 2,
    top - arc.height * 0.29,
    arc.right,
    top + arc.height * 0.4,
  )
  g.strokeStyle = '#a2d9ff'
  g.lineWidth = 3
  g.stroke()
  const sheen = g.createLinearGradient(0, top, 0, top + arc.height)
  sheen.addColorStop(0, '#81ccff3d')
  sheen.addColorStop(1, '#73bfff00')
  g.lineTo(arc.right - arc.width * 0.05, top + arc.height)
  g.lineTo(arc.left + arc.width * 0.05, top + arc.height)
  g.fillStyle = sheen
  g.fill()
  g.font = '600 11px DM'
  g.fillStyle = '#b4d5ed'
  g.fillText('S C R E E N', box.width / 2, top + arc.height * 0.54)
  g.font = '500 ' + map.style.getPropertyValue('--num') + ' DM'
  g.lineWidth = 1
  for (const seat of seats) {
    const { x: cx, y: cy, size } = seat.map
    const px = cx - scroll
    if (px < -size || px > box.width + size) continue
    const chosen = seat.element.dataset.state === 'selected'
    const highlight = seat === s || chosen
    g.beginPath()
    g.roundRect(px - size / 2, cy - size / 2, size, size, size * 0.15)
    if (seat.booked || highlight) {
      g.fillStyle = highlight ? '#69dfbb' : '#292d37'
      g.fill()
    } else {
      g.strokeStyle = '#4bb799'
      g.stroke()
    }
    g.fillStyle = highlight ? '#092d23' : seat.booked ? '#757b89' : '#69dfbb'
    g.fillText(chosen ? '✓' : seat.col + 1, px, cy + 1)
    if (seat.label) {
      g.fillStyle = '#a1a9b8'
      g.fillText(seat.letter, parseFloat(seat.label.style.left) - scroll, cy)
    }
  }
  document.body.append(layer)
  const dx = box.width * 0.5 - x,
    dy = innerHeight * 0.48 - box.y - y
  const frames = [
    { transform: 'scale(1)', opacity: 1 },
    {
      transform:
        'translate(' + dx * 0.75 + 'px,' + dy * 0.75 + 'px) scale(2.35)',
      opacity: 1,
      offset: 0.4,
    },
    {
      transform: 'translate(' + dx + 'px,' + dy + 'px) scale(8)',
      opacity: 0,
      offset: 1,
    },
  ]
  return { frames, layer }
}
