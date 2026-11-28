import { reactive, watch } from 'vue'
import { PALETTE, nextColor, toKey, uid } from './utils'

const STORAGE_KEY = 'githabit.data.v1'

export const DEFAULT_GROUPS = [
  {
    id: 'grp_health',
    title: 'Health',
    habits: [
      { id: 'hab_gym', name: 'Gym', color: '#f43f5e' },
      { id: 'hab_walking', name: 'Walking', color: '#f59e0b' },
      { id: 'hab_running', name: 'Running', color: '#10b981' },
    ],
  },
  {
    id: 'grp_music',
    title: 'Music instruments practice',
    habits: [
      { id: 'hab_guitar', name: 'Guitar', color: '#8b5cf6' },
      { id: 'hab_bass', name: 'Bass', color: '#3b82f6' },
      { id: 'hab_drums', name: 'Drums', color: '#ec4899' },
    ],
  },
]

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function normalizeColor(color, fallback) {
  let value = typeof color === 'string' ? color.trim() : ''
  if (/^#[0-9a-f]{3}$/i.test(value)) {
    value = '#' + [...value.slice(1)].map((char) => char + char).join('')
  }
  return /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : fallback
}

/**
 * Accepts data from local storage or an imported file and returns a clean,
 * defensive copy of the shape this app understands.
 */
export function sanitizeData(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.groups)) {
    throw new Error('This file does not look like a GitHabit export.')
  }

  const usedHabitIds = new Set()
  const usedGroupIds = new Set()

  const groups = raw.groups
    .map((group) => {
      if (!group || typeof group !== 'object') return null

      let groupId = typeof group.id === 'string' && group.id ? group.id : uid('grp')
      while (usedGroupIds.has(groupId)) groupId = uid('grp')
      usedGroupIds.add(groupId)

      const habits = (Array.isArray(group.habits) ? group.habits : [])
        .map((habit, index) => {
          if (!habit || typeof habit !== 'object') return null
          const name = String(habit.name ?? '').trim().slice(0, 60)
          if (!name) return null

          let habitId = typeof habit.id === 'string' && habit.id ? habit.id : uid('hab')
          while (usedHabitIds.has(habitId)) habitId = uid('hab')
          usedHabitIds.add(habitId)

          return {
            id: habitId,
            name,
            color: normalizeColor(habit.color, PALETTE[index % PALETTE.length]),
          }
        })
        .filter(Boolean)

      if (!habits.length) return null

      return {
        id: groupId,
        title: String(group.title ?? 'Untitled group').trim().slice(0, 80) || 'Untitled group',
        habits,
      }
    })
    .filter(Boolean)

  const knownHabits = new Set(
    groups.flatMap((group) => group.habits.map((habit) => habit.id)),
  )

  const entries = {}
  if (raw.entries && typeof raw.entries === 'object' && !Array.isArray(raw.entries)) {
    for (const [date, ids] of Object.entries(raw.entries)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Array.isArray(ids)) continue
      const valid = [...new Set(ids.map(String).filter((id) => knownHabits.has(id)))]
      if (valid.length) entries[date] = valid
    }
  }

  return { groups, entries }
}

function loadSaved() {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY)
    if (!raw) return null
    return sanitizeData(JSON.parse(raw))
  } catch {
    return null
  }
}

const saved = loadSaved()

export const store = reactive(
  saved
    ? { groups: saved.groups, entries: saved.entries }
    : { groups: clone(DEFAULT_GROUPS), entries: {} },
)

let saveTimer = null
watch(
  store,
  () => {
    clearTimeout(saveTimer)
    saveTimer = setTimeout(() => {
      try {
        globalThis.localStorage?.setItem(
          STORAGE_KEY,
          JSON.stringify({
            version: 1,
            groups: store.groups,
            entries: store.entries,
          }),
        )
      } catch {
        /* Storage can be unavailable (private mode / blocked file origins). */
      }
    }, 120)
  },
  { deep: true },
)

/* ---------------------------------------------------------------- actions --- */

export function isLogged(dateKey, habitId) {
  return (store.entries[dateKey] || []).includes(habitId)
}

export function toggleHabit(dateKey, habitId) {
  const current = new Set(store.entries[dateKey] || [])
  if (current.has(habitId)) current.delete(habitId)
  else current.add(habitId)

  if (current.size) store.entries[dateKey] = [...current]
  else delete store.entries[dateKey]
}

function stripHabitEntries(habitIds) {
  const remove = new Set(habitIds)
  for (const [date, ids] of Object.entries(store.entries)) {
    const next = ids.filter((id) => !remove.has(id))
    if (next.length) store.entries[date] = next
    else delete store.entries[date]
  }
}

export function saveGroup(group) {
  const clean = {
    id: group.id || uid('grp'),
    title: String(group.title || '').trim(),
    habits: (group.habits || [])
      .map((habit) => ({
        id: habit.id || uid('hab'),
        name: String(habit.name || '').trim(),
        color: normalizeColor(habit.color, nextColor()),
      }))
      .filter((habit) => habit.name),
  }

  const index = store.groups.findIndex((item) => item.id === clean.id)

  if (index >= 0) {
    const previous = store.groups[index]
    const kept = new Set(clean.habits.map((habit) => habit.id))
    const removed = previous.habits
      .map((habit) => habit.id)
      .filter((id) => !kept.has(id))
    if (removed.length) stripHabitEntries(removed)
    store.groups[index] = clean
  } else {
    store.groups.push(clean)
  }

  return clean
}

export function removeGroup(groupId) {
  const group = store.groups.find((item) => item.id === groupId)
  if (!group) return
  stripHabitEntries(group.habits.map((habit) => habit.id))
  store.groups = store.groups.filter((item) => item.id !== groupId)
}

export function moveGroup(groupId, targetIndex) {
  const from = store.groups.findIndex((group) => group.id === groupId)
  if (from < 0) return

  const next = [...store.groups]
  const [group] = next.splice(from, 1)
  const index = Math.max(0, Math.min(targetIndex, next.length))
  next.splice(index, 0, group)

  if (index !== from) store.groups = next
}

/* ------------------------------------------------------------ import/export --- */

export function exportData() {
  const filename = `githabit-${toKey(new Date())}.json`
  const payload = {
    app: 'GitHabit',
    version: 1,
    exportedAt: new Date().toISOString(),
    groups: store.groups,
    entries: store.entries,
  }

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
  return filename
}

export async function readImportFile(file) {
  const text = await file.text()
  let data
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('That file is not valid JSON.')
  }
  return sanitizeData(data)
}

export function importData(data) {
  const clean = sanitizeData(data)
  store.groups = clean.groups
  store.entries = clean.entries
}
