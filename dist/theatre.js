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

const velvet = new Image()
velvet.src = 'assets/velvet.webp'
const hall = new Image()
hall.src = 'assets/palace.webp'
let w, h, ratio
const map = document.querySelector('#map')
export function resize() {
  const main = document.querySelector('main')
  w = main.clientWidth
  h = main.clientHeight
  if (document.body.classList.contains('view')) {
    ratio = Math.min(2, Math.max(1.25, devicePixelRatio))
    canvas.width = Math.round(w * ratio)
    canvas.height = Math.round(h * ratio)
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
  return { project, focal }
}
export function measurements(s) {
  const z = s.z - 0.14,
    y = base + sh / 2 - s.y - 1.16
  const angle = Math.atan2(sw / 2 - s.x, z) + Math.atan2(sw / 2 + s.x, z)
  return [Math.hypot(s.x, z, y).toFixed(1), Math.round((angle * 180) / Math.PI)]
}
// Subdivide the projection surface into small texture patches.
function texture(a, b, d, u, v, du, dv, photo = film) {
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
    photo,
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
// A texture patch placed on a plane of the room. Project every corner
// independently so doors, lamps and curtains keep their depth when panning.
function surface(point, sx, sy, width, height, cols, rows) {
  if (!hall.naturalWidth) return
  const du = width / cols,
    dv = height / rows
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const a = point(i / cols, j / rows),
        b = point((i + 1) / cols, j / rows),
        d = point(i / cols, (j + 1) / rows),
        e = point((i + 1) / cols, (j + 1) / rows)
      const patch = [a, b, e, d]
      if (
        patch.every((p) => p[2] <= 0) ||
        patch.every((p) => p[0] < 0) ||
        patch.every((p) => p[0] > w) ||
        patch.every((p) => p[1] < 0) ||
        patch.every((p) => p[1] > h)
      )
        continue
      texture(a, b, d, sx + i * du, sy + j * dv, du, dv, hall)
      texture(e, d, b, sx + (i + 1) * du, sy + (j + 1) * dv, -du, -dv, hall)
    }
}
function room(P, s, moving) {
  const roof = 8.4,
    wall = 9.45
  const quad = (points, color) =>
    panel(
      points.map((p) => P(...p)),
      color,
    )
  const strip = (a, b, color, width) => line([P(...a), P(...b)], color, width)
  const dark = document.body.classList.contains('dim')
  const center = P(0, base + sh / 2, 0)
  halo(center[0], center[1], center[3] * 15, center[3] * 9, '#263047')
  quad(
    [
      [-wall, 0, 0],
      [wall, 0, 0],
      [wall, 0, 20],
      [-wall, 0, 20],
    ],
    '#12111a',
  )
  quad(
    [
      [-wall, roof, 0],
      [wall, roof, 0],
      [wall, roof, 20],
      [-wall, roof, 20],
    ],
    '#0d090b',
  )
  for (let z = 0.15; z < 19; z += 2.25) {
    strip([-wall, roof, z], [wall, roof, z], '#241817', 1.7)
    for (const x of [-7.8, -5, 5, 7.8]) {
      const [u, v, d, k] = P(x, roof, z)
      if (d < 0.3) continue
      halo(u, v, k * 0.62, k * 0.3, '#e9893555')
      line(
        [
          [u - k * 0.08, v],
          [u + k * 0.08, v],
        ],
        '#ffdb9bb5',
        2,
      )
    }
  }
  for (const side of [-1, 1]) {
    const x = wall * side
    // Textures from the side panels repeat along the depth of the room.
    for (let i = 0; i < 3; i++) {
      const z = i * 7.3
      surface(
        (u, v) => P(x, roof * (1 - v), z + u * 7.3),
        side < 0 ? 408 : 1534,
        32,
        side < 0 ? -403 : 403,
        410,
        moving ? 7 : 18,
        moving ? 3 : 7,
      )
      strip([x, roof, z], [x, roof, z + 7.3], '#bb6d2b', 1.3)
      strip([x, 0.16, z], [x, 0.16, z + 7.3], '#da803b', 1.5)
    }
    surface(
      (u, v) => P(side * (7.05 + u * (wall - 7.05)), roof * (1 - v), 0),
      side < 0 ? 519 : 1423,
      36,
      side < 0 ? -110 : 110,
      412,
      4,
      moving ? 4 : 9,
    )
    for (const r of seats.filter((t) => t.col === 4 && t.row < s.row)) {
      for (let j = 0; j < 2; j++) {
        const z = r.z - 0.61 + j * 0.61,
          y = r.y + 0.12 * j
        strip([side * 3.78, y, z], [side * 4.54, y, z], '#fcaa5c', 1.9)
      }
    }
  }
  quad(
    [
      [-7.1, 0, 0.1],
      [7.1, 0, 0.1],
      [7.1, 0.32, 0.1],
      [-7.1, 0.32, 0.1],
    ],
    '#070510',
  )
  strip([-7.1, 0.32, 0.1], [7.1, 0.32, 0.1], '#69728d', 1.2)
  const glow = P(0, 0, 1)
  halo(glow[0], glow[1], glow[3] * 9, glow[3] * 1.7, '#4267ab59')
  c.fillStyle = dark ? '#00020ae3' : '#09051644'
  c.fillRect(0, 0, w, h)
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
    gradient(left[0], left[1], pad[0], pad[1], ['#31070a', '#180608']),
  )
  for (const side of [-1, 1]) {
    const u = side * 0.31
    const front = pt(u, 0.64, -0.57),
      arm = pt(u, 0.64, 0),
      tip = pt(u, 1.0, -0.08)
    const foot = pt(u, 0.12, 0)
    panel(
      [pt(u, 0.47, -0.63), pt(u, 0.32, -0.63), foot, pt(u, 0.45, 0)],
      '#210a0d',
    )
    panel([front, arm, foot, pt(u, 0.12, -0.28), pt(u, 0.53, -0.57)], '#130a0c')
    panel(
      [
        front,
        pt(u + side * 0.052, 0.64, -0.57),
        pt(u + side * 0.052, 0.64, 0),
        arm,
      ],
      '#3a2525',
    )
    const shoulder = pt(u, 1.02, 0.08),
      bottom = side < 0 ? d : e
    panel(
      [shoulder, tip, pt(u, 0.49, -0.19), bottom],
      gradient(tip[0], tip[1], foot[0], foot[1], [
        '#481217',
        '#25070d',
        '#0b0305',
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
      ? ['#f78376', '#9d1821', '#631420', '#380811', '#190408']
      : ['#e07870', '#951421', '#610d17', '#3f090d', '#1b0506'],
  )
  c.fill()
  c.lineWidth = Math.max(1, width * 0.005)
  c.strokeStyle = '#070c1c'
  c.stroke()
  c.save()
  c.clip()
  if (velvet.naturalWidth && width > 15) {
    // Use the padded fabric on the back panel, with the armrests as separate geometry.
    c.save()
    c.globalAlpha = 0.83
    c.transform(
      (b[0] - a[0]) / 775,
      (b[1] - a[1]) / 775,
      (d[0] - a[0]) / 450,
      (d[1] - a[1]) / 450,
      a[0],
      a[1],
    )
    c.drawImage(velvet, -33, -78, 840, 560)
    c.restore()
  }
  c.fillStyle = gradient(a[0], a[1], a[0], a[1] + width * 0.72, [
    '#16152b20',
    '#0e071384',
    '#0401059e',
  ])
  c.fillRect(0, 0, w, h)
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
  room(P, s, moving)
  projectFilm(P, moving)
  const visible = seats.filter(
    (seat) => seat.row < s.row && P(seat.x, seat.y + 1, seat.z)[2] > 0.08,
  )
  visible.sort(
    (a, b) =>
      Math.hypot(b.x - s.x, b.z - s.z) - Math.hypot(a.x - s.x, a.z - s.z),
  )
  c.save()
  for (const seat of visible) {
    seatBack(seat, P, !seat.booked)
  }
  c.restore()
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

// Keep a composited copy of the flat plan while moving into the preview.
export function snapshot(s) {
  const chart = document.querySelector('#chart')
  const layer = chart.cloneNode(true)
  const box = chart.getBoundingClientRect()
  const scroll = map.scrollLeft
  const x = s.map.x - scroll,
    y = s.map.y
  layer.removeAttribute('id')
  layer.className = 'flying'
  layer.inert = true
  layer.setAttribute('aria-hidden', 'true')
  Object.assign(layer.style, {
    top: box.y + 'px',
    height: box.height + 'px',
    transformOrigin: x + 'px ' + y + 'px',
  })
  document.body.append(layer)
  layer.querySelector('#map').scrollLeft = scroll
  layer.querySelectorAll('.seat')[s.index].classList.add('target')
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
