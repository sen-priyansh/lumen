// All positions in the auditorium are in metres. The screen faces +Z.
export const screenWidth = 14,
  screenHeight = 5.86,
  screenBase = 1.45
export const seats = Array.from({ length: 144 }, (_, index) => {
  const row = Math.floor(index / 18),
    col = index % 18
  const letter = 'ABCDEFGH'[row]
  const side = col < 4 ? -1 : col > 13 ? 1 : 0
  const x = (col - 8.5) * 0.72 + side * 1.02
  const z = 7.4 + row * 1.22 - 0.012 * x * x
  return {
    id: letter + (col + 1),
    index,
    row,
    col,
    letter,
    x,
    y: row * 0.24,
    z,
    side,
  }
})

const upholstery = {
  available: [
    '#a6c7ff',
    '#659aff',
    '#4275f7',
    '#2859d9',
    '#163fa7',
    '#082467',
    '#040f34',
  ],
  booked: [
    '#8993aa',
    '#636e85',
    '#4a5368',
    '#373e50',
    '#272e40',
    '#161c2a',
    '#090e18',
  ],
  selected: [
    '#dafff8',
    '#99ffeb',
    '#4ff4d0',
    '#20dabc',
    '#0f947f',
    '#05564d',
    '#023331',
  ],
}
// Layered, rounded upholstery. Reuse the same materials in the legend.
function makeChair(colors) {
  const [a, b, c, d, e, f, g] = colors
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 88">
 <defs>
 <linearGradient id="back" x2="0" y2="1">
 <stop stop-color="${a}"/><stop offset=".045" stop-color="${b}"/>
 <stop offset=".3" stop-color="${c}"/><stop offset=".73" stop-color="${d}"/><stop offset="1" stop-color="${e}"/></linearGradient>
 <linearGradient id="shade">
 <stop stop-color="${f}"/><stop offset=".11" stop-color="${e}" stop-opacity=".15"/><stop offset=".35" stop-color="white" stop-opacity=".035"/><stop offset=".84" stop-color="${e}" stop-opacity="0"/><stop offset="1" stop-color="${f}"/></linearGradient>
 <linearGradient id="pad" x2="0" y2="1"><stop stop-color="${e}"/><stop offset=".42" stop-color="${d}"/><stop offset=".77" stop-color="${c}"/><stop offset=".85" stop-color="${b}"/><stop offset="1" stop-color="${e}"/></linearGradient>
 <linearGradient id="arm" x2="1" y2=".15"><stop stop-color="${e}"/><stop offset=".25" stop-color="${b}"/><stop offset=".65" stop-color="${c}"/><stop offset="1" stop-color="${e}"/></linearGradient>
 <path id="shell" d="M13 22Q13 7 26 5Q50 1 74 5Q87 7 87 22L84 55Q84 61 75 61H25Q16 61 16 55Z"/>
 <g id="side"><rect x="5" y="39" width="14" height="40" rx="6" fill="${f}"/><rect x="5" y="36" width="14" height="33" rx="6" fill="url(#arm)"/><path d="M6 43Q7 35 15 38" fill="none" stroke="${a}" stroke-width="2"/></g>
 </defs>
 <rect x="12" y="38" width="76" height="45" rx="11" fill="${g}"/>
 <use href="#shell" fill="url(#back)"/><use href="#shell" fill="url(#shade)"/>
 <path d="M22 51L20 21Q20 11 30 10Q50 7 70 10Q80 11 80 21L78 51" fill="none" stroke="${f}" stroke-width="1.5" opacity=".35"/>
 <path d="M20 54Q50 51 80 54L83 71Q83 76 77 76H23Q17 76 17 71Z" fill="url(#pad)"/>
 <use href="#side"/><use href="#side" transform="translate(100) scale(-1 1)"/>
 </svg>`
  return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg)
}
export const chair = Object.fromEntries(
  Object.entries(upholstery).map(([key, c]) => [key, makeChair(c)]),
)
