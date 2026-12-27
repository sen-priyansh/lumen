import { seats } from './seats.js'
import { drawView, resize, measurements } from './theatre.js'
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
  position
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
  b.innerHTML = '<span>' + (s.col + 1) + '</span>'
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
  const [dist, angle] = measurements(s)
  t.textContent = s.id + ' · ' + dist + 'm · ' + angle + '°'
  t.hidden = false
  t.style.left =
    Math.max(
      70,
      Math.min($('map').offsetWidth - 70, s.map.x - $('map').scrollLeft),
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
    b.classList.toggle('sweetSeat', !s.booked && ['E9', 'E10'].includes(s.id))
  }
  const list = [...selected].join(', ')
  $('selection').textContent = selected.size
    ? selected.size + ' seat' + (selected.size === 1 ? '' : 's')
    : '0 seats'
  $('selection').title = list
  $('label').textContent = selected.size ? list : 'Select your seats'
  $('label').title = list
  $('label').classList.toggle('chosen', !!selected.size)
  document.querySelector('.total b').textContent = money(selected.size * price)
  syncSeat()
}
const reduced = matchMedia('(prefers-reduced-motion:reduce)')
function fit() {
  resize()
  if (active && main.clientWidth) drawView(active, look, lens)
}
function syncSeat() {
  if (!active || active.booked) {
    active = seats.find((s) => !s.booked) || seats[80]
    position = active
    look = { x: 0, y: 0 }
    cancelAnimationFrame(frame)
    fit()
  }
  preview()
}
function preview() {
  const [dist, angle] = measurements(active)
  $('current').textContent = 'Seat ' + active.id
  $('stats').textContent = '·  ' + dist + 'm  ·  ' + angle + '°'
  $('seatName').textContent = 'Seat ' + active.id + ' · ₹350'
  for (const seat of seats)
    seat.element.classList.toggle('current', seat === active)
  $('select').disabled = active.booked
  $('continue').disabled = active.booked && !selected.size
  $('continue').innerHTML =
    (selected.size ? 'Continue' : 'Select seat') + icon('chevron-right')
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
function mode(value) {
  document.body.dataset.mode = value
  for (const b of document.querySelectorAll('button[data-mode]'))
    b.setAttribute('aria-pressed', b.dataset.mode === value)
  const inspector = $('select').parentElement
  if (value === 'view') main.append(inspector)
  else document.querySelector('aside').append(inspector)
  fit()
}
for (const b of document.querySelectorAll('button[data-mode]'))
  b.onclick = () => mode(b.dataset.mode)
function openSeat(s) {
  if (s.booked) return
  $('tooltip').hidden = true
  if (!reduced.matches && $('map').clientWidth) {
    const wave = document.createElement('div')
    wave.className = 'wave'
    Object.assign(wave.style, {
      top: s.map.y + 'px',
      left: s.map.x - $('map').scrollLeft + 'px',
    })
    $('chart').append(wave)
    setTimeout(() => wave.remove(), 640)
  }
  const start = position || active
  active = s
  look = { x: 0, y: 0 }
  preview()
  cancelAnimationFrame(frame)
  const now = performance.now()
  function move(time) {
    const k = reduced.matches ? 1 : Math.min(1, Math.max(0, time - now) / 570)
    const pos = { ...active }
    for (const key of ['x', 'y', 'z', 'row'])
      pos[key] = start[key] + (active[key] - start[key]) * k * k * (3 - 2 * k)
    position = pos
    if (main.clientWidth) drawView(pos, look, lens, k < 1)
    if (k < 1) frame = requestAnimationFrame(move)
  }
  frame = requestAnimationFrame(move)
}
function browse(direction) {
  let i = active.index + direction
  while (seats[i]?.booked) i += direction
  if (seats[i]) openSeat(seats[i])
}
$('prev').onclick = () => browse(-1)
$('next').onclick = () => browse(1)
$('select').onclick = () => {
  if (active.booked) return
  selected.has(active.id) ? selected.delete(active.id) : selected.add(active.id)
  update()
}
$('reset').onclick = () => {
  look = { x: 0, y: 0 }
  fit()
}
function immersive(on) {
  document.body.classList.toggle('immersive', on)
  $('fullscreen').innerHTML =
    icon(on ? 'minimize' : 'maximize') +
    '<span>' +
    (on ? 'Exit Fullscreen' : 'Fullscreen Theater') +
    '</span>'
  $('fullscreen').ariaLabel = on ? 'Exit Fullscreen' : 'Fullscreen Theater'
  fit()
}
document.onfullscreenchange = () => immersive(!!document.fullscreenElement)
$('fullscreen').onclick = async () => {
  if (document.fullscreenElement) return document.exitFullscreen()
  if (document.body.classList.contains('immersive')) return immersive(false)
  immersive(true)
  try {
    await document.documentElement.requestFullscreen()
  } catch {}
}
$('pov').onpointerdown = (e) => {
  if (e.target.closest('button')) return
  position = active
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
    : Math.min(main.offsetWidth * 0.59, main.offsetHeight * 0.99)
  pan(
    drag.look.x + (drag.x - e.clientX) / f,
    drag.look.y + (e.clientY - drag.y) / f,
  )
}
$('pov').onlostpointercapture = () => {
  drag = null
  $('pov').classList.remove('drag')
  cancelAnimationFrame(frame)
  if (active && main.clientWidth) drawView(active, look, lens)
}
window.onkeydown = (e) => {
  if (!active || modal.open) return
  if (e.defaultPrevented) return
  if (e.key === 'Escape') {
    if (document.body.classList.contains('immersive')) immersive(false)
    else mode('split')
  }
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
  if (!selected.size) return $('select').click()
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
  $('map').scrollLeft =
    (seats[8].map.x + seats[9].map.x - $('map').clientWidth) / 2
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
active = seats.find((s) => s.id === 'E9')
update()
if (!active.booked && active.id === 'E9') selected.add(active.id)
update()
mode('split')
const observer = new ResizeObserver(fit)
observer.observe(main)
observer.observe($('map'))
