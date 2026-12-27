import {
  seats,
  screenWidth as sw,
  screenHeight as sh,
  screenBase as base,
} from './seats.js'
const canvas = document.querySelector('canvas'),
  c = canvas.getContext('2d', { alpha: false })
const film = new Image()
film.src = 'assets/orbit.webp'
const clamp = (a, l, h) => Math.max(l, Math.min(h, a)),
  mix = (a, b, t) => a + (b - a) * t

let w, h, ratio, screenBox
const map = document.querySelector('#map')
export function resize() {
  w = canvas.clientWidth
  h = canvas.clientHeight
  ratio = Math.min(2, Math.max(1.25, devicePixelRatio))
  canvas.width = Math.round(w * ratio)
  canvas.height = Math.round(h * ratio)
  c.setTransform(ratio, 0, 0, ratio, 0, 0)
  const width = Math.min(w * 0.65, h * 1.4)
  const height = Math.min(h * 0.267, width * 0.29)
  screenBox = { width, height, top: h * 0.042, curve: width * 0.031 }
  if (w < 740 && h > w * 0.64) {
    screenBox.width = w * 0.86
    screenBox.height = Math.min(h * 0.26, w * 0.29)
    screenBox.top = h * 0.07
  }
  const { height: bh, top } = screenBox
  const start = Math.max(top + bh + h * 0.122, h * 0.38)
  const gap = Math.min((h - start) / (7.85 + 0.49), w * 0.095)
  const zoomed = map.classList.contains('large') && w < 701
  const planWidth = zoomed ? Math.max(w, Math.min(950, gap * 30)) : w
  const pitch = Math.min(planWidth * (w < 701 ? 0.043 : 0.041), gap * 1.19)
  const y0 = start + Math.max(0, (h - start - gap * 8.34) * 0.35)
  const label = document.querySelector('#label')
  label.style.top = top + bh + (y0 - top - bh) * 0.33 + 'px'
  for (const s of seats) {
    const size = pitch * (0.815 + (0.185 * s.row) / 7)
    const x = (s.x / 0.72) * size
    const y =
      y0 +
      gap * 0.24 +
      s.row * gap +
      gap * 0.012 * (s.row - 3.5) ** 2 -
      gap * 0.45 * (s.x / 7.14) ** 2
    s.map = { x: planWidth * 0.5 + x, y, size, gap }
    Object.assign(s.element.style, {
      left: s.map.x + 'px',
      top: y + 'px',
      width: size + 'px',
      height: Math.min(1.25 * size, gap) + 'px',
    })
    s.element.firstChild.style.height = Math.min(0.9 * size, gap * 0.895) + 'px'
    if (s.label)
      Object.assign(s.label.style, {
        left:
          planWidth * 0.5 + Math.sign(x) * (Math.abs(x) + 0.99 * size) + 'px',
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
function overview() {
  const { width, height, top } = screenBox
  halo(w / 2, 0, width * 1.05, h * 0.93, '#163a79a8')
  halo(w / 2, h * 0.7, width * 0.8, h * 0.59, '#0b204688')
  for (const side of [-1, 1]) {
    c.save()
    if (side === 1) {
      c.translate(w, 0)
      c.scale(-1, 1)
    }
    const edge = (w - width) * 0.5
    // Recessed acoustic wall panels with narrow light channels.
    for (let i = 0; i < 6; i++) {
      const x = edge * (0.94 - 0.094 * (1.72 ** i - 1))
      const y = h * (0.357 + 0.035 * (1.72 ** i - 1))
      const d = edge * 0.072 * 1.72 ** i
      panel(
        [
          [x, 0],
          [x, y],
          [x - d, y + h * 0.12],
          [x - d, 0],
        ],
        gradient(x, 0, x - d, 0, ['#030711', '#101c34', '#050a16']),
      )
      const led = x - d * 0.19
      const start = y * 0.17 - i * h * 0.03
      halo(led, y * 0.47, d * 0.8, y * 0.66, '#2355d25c')
      line(
        [
          [led, start],
          [led, y * 0.87],
        ],
        gradient(0, start, 0, y * 0.87, [
          '#163e9533',
          '#598dff',
          '#356effb0',
          '#15349a00',
        ]),
        Math.max(1, d * 0.031),
      )
      line(
        [
          [x, y],
          [x - d, y + h * 0.114],
        ],
        '#1b306044',
      )
    }
    c.fillStyle = gradient(0, 0, 0, h * 0.72, [
      '#05070ff5',
      '#05070e17',
      '#05070e22',
      '#05070e',
    ])
    c.fillRect(0, 0, edge, h)
    c.restore()
  }
  for (const s of seats) {
    if (s.col !== 4 && s.col !== 13) continue
    const { x, y, size, gap } = s.map
    const px = x + Math.sign(s.x) * size * 1.19 - map.scrollLeft
    for (const offset of [-0.25, 0.25]) {
      const py = y + gap * offset
      const k = Math.min(size * 0.24, 12)
      halo(px, py, k * 1.65, 5, '#4479ff56')
      line(
        [
          [px - k / 2, py],
          [px + k / 2, py],
        ],
        '#8ab1ffb3',
        1.35,
      )
    }
  }
}
function mapScreen(u, v) {
  const { top, width, height, curve } = screenBox
  return [
    w * 0.5 + width * (u - 0.5),
    top + v * height + curve * (2 * u - 1) ** 2 * (1 - v * 0.27),
  ]
}
function drawMapScreen() {
  const { top, width, height } = screenBox
  const stripes = Math.ceil(width / 3)
  const outline = []
  for (let i = 0; i <= stripes; i++) outline.push(mapScreen(i / stripes, 0))
  for (let i = stripes; i >= 0; i--) outline.push(mapScreen(i / stripes, 1))
  halo(w / 2, top + height, width * 0.79, height * 0.67, '#337cff70')
  c.save()
  c.shadowBlur = 38 * ratio
  c.shadowColor = '#427cef99'
  panel(outline, '#315495')
  c.shadowBlur = 0
  c.clip()
  if (film.naturalWidth) {
    const dw = width / stripes
    // Let the scenic margins take more of the panoramic stretch.
    const warp = (u) =>
      film.width *
      (u -
        Math.max(0, 1 - (height * 3) / width) *
          0.095 *
          Math.sin(2 * Math.PI * u))
    const crop = clamp((width / height - 3) * 0.022, 0, 0.056) * film.height
    for (let i = 0; i < stripes; i++) {
      const [x, y] = mapScreen(i / stripes, 0)
      const dh = mapScreen(i / stripes, 1)[1] - y
      c.drawImage(
        film,
        warp(i / stripes),
        crop,
        warp((i + 1) / stripes) - warp(i / stripes) + 1,
        film.height - 2 * crop,
        x,
        y - 1,
        dw + 1,
        dh + 2,
      )
    }
  }
  c.restore()
  line(outline, '#9ac1ff85', 1.1)
  c.shadowColor = '#5695ff'
  c.shadowBlur = 14
  line(outline.slice(stripes + 1), '#bddfffdf', 1.8)
  c.shadowBlur = 0
}
export function drawMap() {
  c.fillStyle = '#05070e'
  c.fillRect(0, 0, w, h)
  overview()
  drawMapScreen()
}
film.onload = () => {
  if (!document.body.classList.contains('view') && screenBox) drawMap()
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
  return { project, focal }
}
export function measurements(s) {
  const z = s.z - 0.14,
    y = base + sh / 2 - s.y - 1.16
  const angle = Math.atan2(sw / 2 - s.x, z) + Math.atan2(sw / 2 + s.x, z)
  return [Math.hypot(s.x, z, y).toFixed(1), Math.round((angle * 180) / Math.PI)]
}
// Subdivide the projection surface into small texture patches.
function texture(a, b, d, u, v, du, dv) {
  c.save()
  const x = (a[0] + b[0] + d[0]) / 3,
    y = (a[1] + b[1] + d[1]) / 3
  const tri = [a, b, d].map(([px, py]) => {
    const length = Math.hypot(px - x, py - y) || 1
    return [px + ((px - x) * 2) / length, py + ((py - y) * 2) / length]
  })
  path(tri)
  c.closePath()
  c.clip()
  c.transform(
    (b[0] - a[0]) / du,
    (b[1] - a[1]) / du,
    (d[0] - a[0]) / dv,
    (d[1] - a[1]) / dv,
    a[0],
    a[1],
  )
  const su = du > 0 ? u : u + du,
    sv = dv > 0 ? v : v + dv
  const dw = Math.abs(du),
    dh = Math.abs(dv)
  c.drawImage(
    film,
    su - 4,
    sv - 4,
    dw + 8,
    dh + 8,
    su - u - 4,
    sv - v - 4,
    dw + 8,
    dh + 8,
  )
  c.restore()
}
function projectFilm(P, moving) {
  const point = (u, v) => P((u - 0.5) * sw, base + sh * (1 - v), 0)
  const corners = [point(0, 0), point(1, 0), point(1, 1), point(0, 1)]
  c.save()
  c.shadowColor = '#588bff77'
  c.shadowBlur = 40
  panel(corners, '#1d2d50')
  c.shadowBlur = 0
  c.clip()
  const cols = moving ? 10 : 24,
    rows = moving ? 4 : 10
  const du = (film.height * sw) / sh / cols,
    dv = film.height / rows
  const margin = (film.width - du * cols) / 2
  if (film.naturalWidth)
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const a = point(i / cols, j / rows),
          b = point((i + 1) / cols, j / rows)
        const d = point(i / cols, (j + 1) / rows),
          e = point((i + 1) / cols, (j + 1) / rows)
        if (
          [a, b, d, e].every(
            (p) => p[0] < 0 || p[0] > w || p[1] < 0 || p[1] > h,
          ) &&
          (Math.max(a[0], b[0], d[0], e[0]) < 0 ||
            Math.min(a[0], b[0], d[0], e[0]) > w ||
            Math.max(a[1], b[1], d[1], e[1]) < 0 ||
            Math.min(a[1], b[1], d[1], e[1]) > h)
        )
          continue
        texture(a, b, d, margin + i * du, j * dv, du, dv)
        texture(e, d, b, margin + (i + 1) * du, (j + 1) * dv, -du, -dv)
      }
  c.restore()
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
    for (let z = 0; z < 19; z += 2) {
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
      const y = i * 0.119,
        z = 6.35 + i * 0.61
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
function seatBack(s, P, lit) {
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
  c.save()
  c.clip()
  const shade = gradient(a[0], a[1], b[0], b[1], [
    '#010418ca',
    '#00051215',
    '#08102600',
    '#050c1811',
    '#010618bb',
  ])
  c.fillStyle = shade
  c.fillRect(0, 0, w, h)
  edge(0.052)
  c.strokeStyle = '#050917aa'
  c.lineWidth = width * 0.009
  c.stroke()
  edge(0.061)
  c.strokeStyle = '#a4c7ff44'
  c.lineWidth = width * 0.004
  c.stroke()
  c.restore()
}
export function drawView(s, look, lens, moving = false) {
  c.fillStyle = '#050711'
  c.fillRect(0, 0, w, h)
  const { project: P } = camera(s, look, lens)
  room(P, s)
  projectFilm(P, moving)
  const visible = seats.filter(
    (seat) => seat.row < s.row && P(seat.x, seat.y + 1, seat.z)[2] > 0.08,
  )
  visible.sort(
    (a, b) =>
      Math.hypot(b.x - s.x, b.z - s.z) - Math.hypot(a.x - s.x, a.z - s.z),
  )
  for (const seat of visible) {
    seatBack(seat, P, !seat.booked)
  }
  const vignette = c.createRadialGradient(
    w / 2,
    h / 2,
    h * 0.22,
    w / 2,
    h / 2,
    Math.hypot(w, h) / 1.9,
  )
  vignette.addColorStop(0, 'transparent')
  vignette.addColorStop(1, '#02040a85')
  c.fillStyle = vignette
  c.fillRect(0, 0, w, h)
}

// A snapshot keeps the entire map, including its seats, in a single
// composited layer during the zoom. Origin is the actual seat location.
export function snapshot(s) {
  const layer = document.createElement('canvas')
  layer.width = canvas.width
  layer.height = canvas.height
  const ctx = layer.getContext('2d')
  ctx.drawImage(canvas, 0, 0)
  const box = canvas.getBoundingClientRect()
  ctx.scale(ratio, ratio)
  for (const { element } of seats) {
    const img = element.firstChild
    const r = img.getBoundingClientRect()
    if (!img.naturalWidth) continue
    ctx.drawImage(img, r.x - box.x, r.y - box.y, r.width, r.height)
  }
  Object.assign(layer.style, {
    position: 'fixed',
    top: box.y + 'px',
    height: box.height + 'px',
    transformOrigin: s.map.x - map.scrollLeft + 'px ' + s.map.y + 'px',
    pointerEvents: 'none',
    zIndex: 3,
  })
  const dx = w / 2 - s.map.x + map.scrollLeft,
    dy = innerHeight * 0.58 - box.y - s.map.y
  document.body.append(layer)
  const frames = [
    { transform: 'scale(1)', opacity: 1, offset: 0 },
    {
      transform: `translate(${dx * 0.66}px,${dy * 0.66}px) scale(2.2)`,
      opacity: 0.97,
      offset: 0.42,
    },
    {
      transform: `translate(${dx}px,${dy}px) scale(7)`,
      opacity: 0,
      offset: 0.88,
    },
    { transform: `translate(${dx}px,${dy}px) scale(8)`, opacity: 0, offset: 1 },
  ]
  return { frames, layer }
}
