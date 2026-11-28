export const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

export const WEEKDAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
export const WEEKDAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export const PALETTE = [
  '#f43f5e',
  '#f59e0b',
  '#10b981',
  '#8b5cf6',
  '#3b82f6',
  '#ec4899',
  '#06b6d4',
  '#a3e635',
  '#fb923c',
  '#e879f9',
]

export const TIMEFRAMES = [
  { id: '3m', label: '3 months', months: 3 },
  { id: '6m', label: '6 months', months: 6 },
  { id: 'year', label: 'Year', months: 12 },
]

/* ------------------------------------------------------------------ ids --- */

export function uid(prefix = 'id') {
  const random =
    globalThis.crypto?.randomUUID?.() ||
    `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`
  return `${prefix}_${random}`
}

export function nextColor(used = []) {
  const free = PALETTE.find((color) => !used.includes(color))
  return free || PALETTE[used.length % PALETTE.length]
}

/* ----------------------------------------------------------------- dates --- */

export const pad2 = (value) => String(value).padStart(2, '0')

export function toKey(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

export function fromKey(key) {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function addDays(date, amount) {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  next.setDate(next.getDate() + amount)
  return next
}

/** Monday-based start of week. */
export function startOfWeek(date) {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const offset = (next.getDay() + 6) % 7
  next.setDate(next.getDate() - offset)
  return next
}

export function formatDayLabel(date) {
  const options = { weekday: 'short', month: 'short', day: 'numeric' }
  if (date.getFullYear() !== new Date().getFullYear()) options.year = 'numeric'
  return new Intl.DateTimeFormat('en-US', options).format(date)
}

/* --------------------------------------------------------------- periods --- */

function resolveStart(tf, offset, now) {
  if (tf.months === 12) {
    return { year: now.getFullYear() + offset, month: 0, months: 12 }
  }

  if (tf.months === 6) {
    const half = Math.floor(now.getMonth() / 6) + offset
    return {
      year: now.getFullYear() + Math.floor(half / 2),
      month: (((half % 2) + 2) % 2) * 6,
      months: 6,
    }
  }

  const quarter = Math.floor(now.getMonth() / 3) + offset
  return {
    year: now.getFullYear() + Math.floor(quarter / 4),
    month: (((quarter % 4) + 4) % 4) * 3,
    months: 3,
  }
}

/**
 * Builds a calendar range (quarter, half-year or full year) as Monday-based
 * week columns. Every column contains all 7 days so the grid can render a
 * GitHub-style weekday layout; days outside the range are marked as such.
 */
export function buildPeriod(timeframeId, offset = 0, now = new Date()) {
  const tf = TIMEFRAMES.find((item) => item.id === timeframeId) || TIMEFRAMES[2]
  const { year, month, months: count } = resolveStart(tf, offset, now)

  const start = new Date(year, month, 1)
  const end = new Date(year, month + count, 0)
  const firstColumn = startOfWeek(start)
  const lastColumn = startOfWeek(end)

  const columns = []
  let cursor = firstColumn
  while (cursor <= lastColumn) {
    columns.push({
      start: cursor,
      days: Array.from({ length: 7 }, (_, i) => addDays(cursor, i)),
    })
    cursor = addDays(cursor, 7)
  }

  let label
  let shortLabel
  if (tf.months === 12) {
    label = String(start.getFullYear())
    shortLabel = label
  } else {
    label = `${MONTHS_SHORT[start.getMonth()]} – ${MONTHS_SHORT[end.getMonth()]} ${end.getFullYear()}`
    shortLabel =
      tf.months === 6
        ? `H${start.getMonth() < 6 ? 1 : 2} ${start.getFullYear()}`
        : `Q${Math.floor(start.getMonth() / 3) + 1} ${start.getFullYear()}`
  }

  return { tf, start, end, columns, label, shortLabel }
}

/**
 * Month captions aligned to week columns. Each column is assigned to the month
 * of its first in-range day, which keeps January's caption over the first
 * partial week instead of the preceding December.
 */
export function buildMonthSegments(period) {
  const segments = []
  let current = null

  period.columns.forEach((column, index) => {
    const firstInRange =
      column.days.find((day) => day >= period.start && day <= period.end) ||
      column.start
    const month = firstInRange.getMonth()

    if (!current || current.month !== month) {
      current = {
        start: index,
        span: 1,
        month,
        label: MONTHS_SHORT[month],
      }
      segments.push(current)
    } else {
      current.span += 1
    }
  })

  return segments
}

/* --------------------------------------------------------------- visuals --- */

/**
 * One solid fill, or 2–4 crisp diagonal stripes for 2–4 habits logged on the
 * same day. Hard stops keep every stripe a separate line instead of a blend.
 */
export function stripeFill(colors) {
  if (!colors.length) return 'transparent'
  if (colors.length === 1) return colors[0]

  const count = Math.min(colors.length, 4)
  const step = 100 / count
  const stops = colors
    .slice(0, count)
    .map((color, index) => `${color} ${index * step}% ${(index + 1) * step}%`)
  return `linear-gradient(45deg, ${stops.join(', ')})`
}
