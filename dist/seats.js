// Metres. Rows A–C are the front stalls. The entrance aisle runs behind C.
export const screenWidth = 14,
  screenHeight = 5.86,
  screenBase = 1.45
export const seats = Array.from({ length: 144 }, (_, index) => {
  const row = Math.floor(index / 18),
    col = index % 18
  const letter = 'ABCDEFGH'[row],
    side = col < 4 ? -1 : col > 13 ? 1 : 0
  const x = (col - 8.5) * 0.72 + side * 1.16
  const y = row * 0.24 + (row >= 3 ? 0.12 : 0)
  const z = 7.4 + row * 1.22 + (row >= 3 ? 1.35 : 0) - 0.015 * x * x
  return { id: letter + (col + 1), index, row, col, letter, x, y, z, side }
})
