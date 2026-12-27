import { seats } from './seats.js'
import { drawView, resize, measurements, snapshot } from './theatre.js'
const $ = (id) => document.getElementById(id)
const icon = (name) =>
  `<svg aria-hidden="true"><use href="assets/icons.svg#${name}"/></svg>`
const main = document.querySelector('main'),
  modal = document.querySelector('dialog')
const price = 350,
  money = (n) => '₹' + n.toLocaleString('en-IN')
const times = ['12:30 PM', '4:00 PM', '7:30 PM', '10:45 PM']
const days = Array.from({ length: 3 }, (_, i) => {
  const date = new Date()
  date.setDate(date.getDate() + i)
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
})
let show = { date: days[0], time: times[2] }
let selected = new Set(),
  active = null,
  lens = 0,
  look = { x: 0, y: 0 },
  drag,
  frame,
  zoom
let bookings = []
try {
  const saved = JSON.parse(localStorage.getItem('lumen-tickets') || '[]')
  bookings = saved.filter(
    (ticket) =>
      ticket &&
      /^\d{1,2} [a-zA-Z]{3,4} \d{4}$/.test(ticket.date) &&
      times.includes(ticket.time) &&
      Array.isArray(ticket.seats) &&
      ticket.seats.every((id) => seats.some((s) => s.id === id)),
  )
} catch {}
const booked =
  'A2 A3 A8 A9 A15 B6 B7 B13 B14 B17 B18 C1 C4 C8 C9 C10 C11 C15 C16 D2 D3 D6 D7 D13 D14 E4 E5 E11 E12 E13 E16 E17 F1 F2 F7 F8 F15 G3 G4 G9 G10 G11 G14 G17 G18 H2 H6 H7 H12 H13 H16'.split(
    ' ',
  )
const legend = {
  available: 'Available',
  booked: 'Booked',
  selected: 'Selected',
}
$('legend').innerHTML = Object.keys(legend)
  .map(
    (k) => `<span class="${k}"><span class="sample"></span>${legend[k]}</span>`,
  )
  .join('')
for (const s of seats) {
  const b = (s.element = document.createElement('button'))
  b.className = 'seat'
  b.innerHTML = '<span>' + (s.col + 1) + '</span>' + icon('check')
  b.style.setProperty('--delay', s.row * 27 + Math.abs(s.col - 8.5) * 7 + 'ms')
  b.onclick = () => openSeat(s)
  b.onpointerenter = (e) => {
    if (e.pointerType === 'mouse') tip(s)
  }
  b.onpointerleave = b.onblur = () => {
    $('tooltip').hidden = true
  }
  b.onfocus = () => {
    if (b.matches(':focus-visible')) tip(s)
  }
  b.onkeydown = (e) => {
    const dir = { ArrowUp: -18, ArrowDown: 18, ArrowLeft: -1, ArrowRight: 1 }[
      e.key
    ]
    if (!dir) return
    e.preventDefault()
    let n = s.index + dir
    while (seats[n]?.booked) n += dir
    seats[n]?.element.focus()
  }
  $('map').append(b)
  if (s.col === 0 || s.col === 17) {
    const el = (s.label = document.createElement('span'))
    el.className = 'letter'
    el.textContent = s.letter
    el.ariaHidden = true
    $('map').append(el)
  }
}
function tip(s) {
  const t = $('tooltip')
  t.textContent =
    s.id +
    '  ·  ' +
    (s.booked ? 'Booked' : selected.has(s.id) ? 'Selected' : money(price))
  t.hidden = false
  t.style.left =
    Math.max(
      58,
      Math.min(main.offsetWidth - 58, s.map.x - $('map').scrollLeft),
    ) + 'px'
  t.style.top = s.map.y - s.map.size * 0.55 - 10 + 'px'
}
function update() {
  const day = days.indexOf(show.date),
    offset = day * 13 + (times.indexOf(show.time) - 2) * 7
  const taken = bookings
    .filter((b) => b.date === show.date && b.time === show.time)
    .flatMap((b) => b.seats)
  $('date').firstElementChild.nextElementSibling.innerHTML =
    (day === 0 ? 'Today, ' : '') +
    show.date.slice(0, -5) +
    '<i></i>' +
    show.time
  for (const s of seats) {
    s.booked =
      booked.includes(seats[(s.index + 144 + offset) % 144].id) ||
      taken.includes(s.id)
    const state = s.booked
      ? 'booked'
      : selected.has(s.id)
        ? 'selected'
        : 'available'
    const b = s.element
    b.disabled = s.booked
    b.setAttribute(
      'aria-label',
      s.id + ', ' + legend[state] + (s.booked ? '' : ', preview seat'),
    )
    b.setAttribute('aria-pressed', selected.has(s.id))
    b.dataset.state = state
    b.lastChild.style.display = selected.has(s.id) ? 'block' : 'none'
  }
  const list = [...selected].join(', ')
  $('selection').textContent = selected.size
    ? selected.size + ' seat' + (selected.size === 1 ? '' : 's')
    : 'Per seat'
  $('selection').title = list
  $('label').textContent = selected.size ? list : 'Select your seats'
  $('label').title = list
  $('hint').lastElementChild.textContent = selected.size
    ? 'Select more seats or continue'
    : 'Tap a seat for a 3D preview'
  $('label').classList.toggle('chosen', !!selected.size)
  document.querySelector('.total b').textContent = money(
    (selected.size || 1) * price,
  )
  $('continue').disabled = !selected.size
}
let previousSize = ''
function fit() {
  previousSize = main.clientWidth + 'x' + main.clientHeight
  resize()
  if (active) drawView(active, look, lens)
}
const reduced = matchMedia('(prefers-reduced-motion:reduce)')
function fly(layer, frames, reverse = false) {
  const duration = reverse ? 340 : 590
  const animation = layer.animate(frames, {
    duration,
    easing: 'cubic-bezier(.42,0,.25,1)',
    direction: reverse ? 'reverse' : 'normal',
  })
  zoom = animation
  animation.onfinish = () => {
    layer.remove()
    if (zoom === animation) zoom = null
  }
}
function finishZoom() {
  if (zoom) {
    zoom.effect.target.remove()
    zoom.cancel()
    zoom = null
  }
}
function preview() {
  const [dist, angle] = measurements(active)
  document.querySelector('.seatInfo h2').textContent =
    'Seat ' + active.id + '  ·  ' + money(price)
  $('stats').innerHTML = dist + ' m to screen<i></i>' + angle + '° view'
  const remove = selected.has(active.id)
  $('select').textContent = remove ? 'Remove seat' : 'Select seat'
  $('select').classList.toggle('remove', remove)
  $('scale').lastElementChild.textContent = lens ? 'Calibrated' : 'Calibrate'
  $('scale').setAttribute(
    'aria-label',
    lens ? 'Adjust calibration' : 'Calibrate screen size',
  )
  $('prev').disabled = !seats.slice(0, active.index).some((s) => !s.booked)
  $('next').disabled = !seats.slice(active.index + 1).some((s) => !s.booked)
  $('dragHint').style.opacity = 1
}
function openSeat(s) {
  if (s.booked) return
  finishZoom()
  document.body.classList.remove('opening')
  const { layer, frames } = reduced.matches ? {} : snapshot(s)
  const surface = $('theatre')
  surface.classList.remove('leaving')
  for (const animation of surface.getAnimations()) animation.cancel()
  active = s
  look = { x: 0, y: 0 }
  $('tooltip').hidden = true
  document.body.classList.add('view')
  $('pov').hidden = $('povInfo').hidden = false
  preview()
  fit()
  if (layer) fly(layer, frames)
  $('back').focus({ preventScroll: true })
}
function back() {
  if (!active) return
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
  document.body.classList.remove('immersive')
  cancelAnimationFrame(frame)
  finishZoom()
  const s = active
  for (const animation of $('theatre').getAnimations()) animation.cancel()
  // Fade the existing compositor layers instead of copying their pixels.
  const theatre = $('theatre')
  const transition = theatre.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: reduced.matches ? 0 : 245,
  })
  theatre.classList.add('leaving')
  transition.onfinish = () => theatre.classList.remove('leaving')
  active = null
  document.body.classList.remove('view')
  $('pov').hidden = $('povInfo').hidden = true
  update()
  fit()
  const map = $('map')
  if (
    s.map.x - map.scrollLeft < 12 ||
    s.map.x - map.scrollLeft > map.clientWidth - 12
  ) {
    map.scrollLeft = s.map.x - map.clientWidth / 2
  }
  const { layer, frames } = reduced.matches ? {} : snapshot(s)
  if (layer) fly(layer, frames, true)
  s.element.focus({ preventScroll: true })
}
function browse(direction) {
  let i = active.index + direction
  while (seats[i]?.booked) i += direction
  if (!seats[i]) return
  const start = active
  active = seats[i]
  look = { x: 0, y: 0 }
  preview()
  cancelAnimationFrame(frame)
  finishZoom()
  const now = performance.now()
  function move(time) {
    const k = reduced.matches ? 1 : Math.min(1, (time - now) / 330)
    const pos = { ...active }
    for (const key of ['x', 'y', 'z'])
      pos[key] = start[key] + (active[key] - start[key]) * k * k * (3 - 2 * k)
    drawView(pos, look, lens, k < 1)
    if (k < 1) frame = requestAnimationFrame(move)
  }
  frame = requestAnimationFrame(move)
}
$('prev').onclick = () => browse(-1)
$('next').onclick = () => browse(1)
$('back').onclick = back
$('select').onclick = () => {
  selected.has(active.id) ? selected.delete(active.id) : selected.add(active.id)
  back()
}
$('reset').onclick = () => {
  look = { x: 0, y: 0 }
  fit()
}
$('fullscreen').onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen()
  else if (document.documentElement.requestFullscreen) {
    try {
      await document.documentElement.requestFullscreen()
    } catch {
      document.body.classList.toggle('immersive')
    }
  } else document.body.classList.toggle('immersive')
}
$('pov').onpointerdown = (e) => {
  if (e.target.closest('button')) return
  finishZoom()
  for (const animation of $('theatre').getAnimations()) animation.cancel()
  drag = { x: e.clientX, y: e.clientY, look }
  $('pov').setPointerCapture(e.pointerId)
  $('pov').classList.add('drag')
}
function pan(x, y) {
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n))
  look = { x: clamp(x, -0.54, 0.54), y: clamp(y, -0.52, 0.49) }
  $('dragHint').style.opacity = 0
  if (drag.pending) return
  drag.pending = true
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(() => {
    if (!active || !drag) return
    drag.pending = false
    drawView(active, look, lens, true)
  })
}
$('pov').onpointermove = (e) => {
  if (!drag) return
  const f = lens
    ? (main.offsetWidth * lens.distance) / lens.width
    : Math.min(main.offsetWidth * 0.54, main.offsetHeight * 1.14)
  pan(
    drag.look.x + (drag.x - e.clientX) / f,
    drag.look.y + (e.clientY - drag.y) / f,
  )
}
$('pov').onlostpointercapture = () => {
  drag = null
  $('pov').classList.remove('drag')
  cancelAnimationFrame(frame)
  if (active) drawView(active, look, lens)
}
window.onkeydown = (e) => {
  if (!active || modal.open) return
  if (e.key === 'Escape') back()
  if (e.key === 'ArrowLeft') browse(-1)
  if (e.key === 'ArrowRight') browse(1)
}
function dialog(title, content) {
  $('content').innerHTML =
    `<div class="row"><h2 id="modalTitle">${title}</h2><button class="close" aria-label="Close">${icon('x')}</button></div>${content}`
  document.querySelector('.close').onclick = () => modal.close()
  if (!modal.open) modal.showModal()
}
modal.onclick = (e) => {
  if (e.target === modal) modal.close()
}
$('scale').onclick = () => {
  dialog(
    'Match real-world scale',
    `<p>Measure the visible width of this preview and the distance from your eyes to your display. Keep your head centered. The screen may extend beyond the display. Drag to look around.</p>
 <form id="measure">
 <label for="width">Preview width (cm)</label><input id="width" type="number" min="2" max="600" step="any" required value="${lens ? lens.width : ''}" placeholder="e.g. 32">
 <label for="distance">Eye distance (cm)</label><input id="distance" type="number" min="5" max="600" step="any" required value="${lens ? lens.distance : ''}" placeholder="e.g. 55">
 <button class="primary">Apply calibration</button></form><button id="defaultLens">Use wide view</button>
 <p>Model based on a 14 × 5.86 m screen, 1.22 m row spacing with a wider aisle behind row C and 1.16 m seated eye height. Recalibrate after resizing.</p>`,
  )
  $('measure').onsubmit = (e) => {
    e.preventDefault()
    const distance = +$('distance').value,
      width = +$('width').value
    lens = { distance, width }
    resetLens()
  }
  $('defaultLens').onclick = () => {
    lens = 0
    resetLens()
  }
  function resetLens() {
    modal.close()
    look = { x: 0, y: 0 }
    preview()
    fit()
  }
}
$('date').onclick = () => {
  let temp = { ...show }
  dialog(
    'Choose a show',
    `<p>Interstellar · IMAX<br>Lumen Cinemas, Mumbai · Screen 01</p><h3>Date</h3><div class="row" id="days"></div>
 <h3>Showtime</h3><div class="row" id="times"></div>${selected.size ? '<small>Changing the show clears your seat selection.</small>' : ''}<button class="primary" id="apply">Apply</button>`,
  )
  function choices(id, key, values) {
    for (const [i, v] of values.entries()) {
      const b = document.createElement('button')
      b.className = 'choice'
      b.innerHTML =
        key === 'time'
          ? v
          : (i
              ? new Date(v).toLocaleDateString('en-GB', { weekday: 'short' })
              : 'Today') +
            '<span>' +
            v.slice(0, -5) +
            '</span>'
      b.setAttribute('aria-pressed', v === temp[key])
      b.onclick = () => {
        temp[key] = v
        for (const child of $(id).children)
          child.setAttribute('aria-pressed', child === b)
      }
      $(id).append(b)
    }
  }
  choices('days', 'date', days)
  choices('times', 'time', times)
  $('apply').onclick = () => {
    if (temp.date !== show.date || temp.time !== show.time) selected.clear()
    show = temp
    update()
    modal.close()
  }
}
function pass(b) {
  return `<div class="pass"><img alt="" src="assets/orbit.webp"><div>
 <div class="row"><strong>Interstellar</strong><span class="format">IMAX</span></div>
 <small>Lumen Cinemas, Mumbai · Screen 01</small>
 <div class="row"><span>${b.date}</span><b>${b.time}</b></div>
 <div class="row"><span>${b.seats.length === 1 ? 'Seat' : 'Seats'}</span><b>${b.seats.join(', ')}</b></div>
 <div class="row"><span>Total</span><strong>${money(price * b.seats.length)}</strong></div>
 </div></div>`
}
$('continue').onclick = () => {
  const order = { ...show, seats: [...selected] }
  dialog(
    'Review booking',
    pass(order) +
      '<small>This is a demo. No payment will be taken.</small><button class="primary" id="confirm">Confirm booking</button>',
  )
  $('confirm').onclick = () => {
    bookings.unshift(order)
    let saved = true
    try {
      localStorage.setItem('lumen-tickets', JSON.stringify(bookings))
    } catch {
      saved = false
    }
    selected.clear()
    update()
    $('tickets').classList.add('new')
    dialog(
      'Booking confirmed',
      pass(order) +
        '<small>Demo ticket saved ' +
        (saved ? 'in My tickets on this device.' : 'for this session.') +
        '</small><button class="primary" id="done">Done</button>',
    )
    $('done').onclick = () => modal.close()
  }
}
$('tickets').onclick = () => {
  $('tickets').classList.remove('new')
  dialog(
    'My tickets',
    bookings.length
      ? bookings.map(pass).join('') +
          '<small>Demo bookings only. These tickets are not valid for admission.</small>'
      : '<p>No tickets yet. Your confirmed demo bookings will appear here.</p><button class="primary" id="choose">Choose seats</button>',
  )
  if ($('choose')) $('choose').onclick = () => modal.close()
}
$('mapZoom').onclick = () => {
  const expanded = $('map').classList.toggle('large')
  $('mapZoom').setAttribute('aria-pressed', expanded)
  $('mapZoom').innerHTML =
    icon(expanded ? 'minus' : 'plus') +
    (expanded ? 'Fit seats' : 'Enlarge seats')
  fit()
  $('map').scrollLeft = (seats[8].map.x + seats[9].map.x - main.clientWidth) / 2
}
$('map').onscroll = () => {
  $('tooltip').hidden = true
}
const lightControls = document.querySelectorAll('[data-light]')
for (const button of lightControls) {
  button.onclick = () => {
    const dimmed = document.body.classList.toggle('dim')
    for (const control of lightControls) {
      control.setAttribute('aria-pressed', dimmed)
      control.title = dimmed ? 'Raise the house lights' : 'Dim the house lights'
      control.setAttribute('aria-label', control.title)
      control.innerHTML = icon(dimmed ? 'lightbulb-off' : 'lightbulb')
    }
    if (active) fit()
  }
}
update()
fit()
if (!reduced.matches) {
  document.body.classList.add('opening')
  setTimeout(() => document.body.classList.remove('opening'), 1250)
}
// Image decoding may finish after an early click or on a slow connection.
window.addEventListener('load', () => {
  if (active) fit()
})
new ResizeObserver(() => {
  const key = main.clientWidth + 'x' + main.clientHeight
  if (key !== previousSize) fit()
}).observe(main)
