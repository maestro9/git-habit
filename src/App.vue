<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import SettingsBar from './components/SettingsBar.vue'
import GroupCalendar from './components/GroupCalendar.vue'
import DayPopover from './components/DayPopover.vue'
import GroupDialog from './components/GroupDialog.vue'
import Icon from './components/Icon.vue'
import {
  exportData,
  importData,
  readImportFile,
  removeGroup,
  saveGroup,
  store,
  toggleHabit,
} from './store'
import {
  buildMonthSegments,
  buildPeriod,
  fromKey,
  toKey,
} from './utils'

/* ------------------------------------------------------------------- view --- */

const timeframe = ref('year')
const offset = ref(0)

const period = computed(() => buildPeriod(timeframe.value, offset.value))
const months = computed(() => buildMonthSegments(period.value))
const label = computed(() => period.value.label)

function changeTimeframe(id) {
  timeframe.value = id
  offset.value = 0
  closePopover()
}

function stepPeriod(delta) {
  offset.value += delta
  closePopover()
}

function goToday() {
  offset.value = 0
  closePopover()
}

/* ------------------------------------------------------------------ theme --- */

function initialTheme() {
  try {
    const saved = localStorage.getItem('githabit.theme')
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    /* ignore */
  }
  return globalThis.matchMedia?.('(prefers-color-scheme: light)').matches
    ? 'light'
    : 'dark'
}

const theme = ref(initialTheme())

watch(
  theme,
  (value) => {
    document.documentElement.dataset.theme = value
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', value === 'dark' ? '#090b10' : '#f3f4f8')
    try {
      localStorage.setItem('githabit.theme', value)
    } catch {
      /* ignore */
    }
  },
  { immediate: true },
)

function toggleTheme() {
  theme.value = theme.value === 'dark' ? 'light' : 'dark'
}

/* ---------------------------------------------------------------- popover --- */

const popover = ref(null)
const popoverGroup = computed(
  () => store.groups.find((group) => group.id === popover.value?.groupId) || null,
)

function onPick({ group, date, x, y }) {
  const dateKey = toKey(date)
  if (group.habits.length === 1) {
    toggleHabit(dateKey, group.habits[0].id)
    return
  }
  popover.value = { groupId: group.id, date: dateKey, x, y }
}

function closePopover() {
  popover.value = null
}

function navigatePopover(delta) {
  if (!popover.value) return
  const date = fromKey(popover.value.date)
  date.setDate(date.getDate() + delta)
  popover.value = { ...popover.value, date: toKey(date) }
}

function toggleFromPopover(habitId) {
  if (!popover.value) return
  toggleHabit(popover.value.date, habitId)
}

watch(popover, (value) => {
  if (value && !popoverGroup.value) popover.value = null
})

/* ----------------------------------------------------------------- dialog --- */

const dialog = ref(null)

function openCreate() {
  closePopover()
  dialog.value = { mode: 'create', group: null }
}

function openEdit(group) {
  closePopover()
  dialog.value = {
    mode: 'edit',
    group: JSON.parse(JSON.stringify(group)),
  }
}

function onSaveGroup(group) {
  const isNew = !store.groups.some((item) => item.id === group.id)
  saveGroup(group)
  dialog.value = null
  showToast(isNew ? 'Habit group created' : 'Habit group updated')
}

function onDeleteGroup() {
  if (!dialog.value?.group) return
  removeGroup(dialog.value.group.id)
  dialog.value = null
  closePopover()
  showToast('Habit group deleted')
}

/* ------------------------------------------------------------------- data --- */

async function onImport(file) {
  try {
    const data = await readImportFile(file)
    importData(data)
    offset.value = 0
    closePopover()
    dialog.value = null
    showToast('Data imported')
  } catch (error) {
    showToast(error.message || 'Could not import that file', 'error')
  }
}

function onExport() {
  try {
    const filename = exportData()
    showToast(`Exported ${filename}`)
  } catch {
    showToast('Could not export data', 'error')
  }
}

/* ------------------------------------------------------------------ toast --- */

const toast = ref(null)
let toastTimer = null

function showToast(message, tone = 'ok') {
  toast.value = { message, tone, id: Date.now() }
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toast.value = null
  }, 2800)
}

onBeforeUnmount(() => clearTimeout(toastTimer))
</script>

<template>
  <div class="app">
    <SettingsBar
      :timeframe="timeframe"
      :period-label="label"
      :offset="offset"
      :theme="theme"
      @update:timeframe="changeTimeframe"
      @prev="stepPeriod(-1)"
      @next="stepPeriod(1)"
      @today="goToday"
      @new-group="openCreate"
      @export="onExport"
      @import="onImport"
      @toggle-theme="toggleTheme"
    />

    <main class="board">
      <div v-if="store.groups.length" class="groups">
        <GroupCalendar
          v-for="group in store.groups"
          :key="group.id"
          :group="group"
          :period="period"
          :months="months"
          :entries="store.entries"
          @pick="onPick"
          @edit="openEdit"
        />
      </div>

      <div v-else class="group-card empty-state">
        <p>No habit groups yet.</p>
        <button class="btn primary" type="button" @click="openCreate">
          <Icon name="plus" :size="15" />
          Create a group
        </button>
      </div>

      <p class="hint">
        <span class="kbd">Click</span> a day to log a habit. Everything is saved
        locally in your browser.
      </p>
    </main>

    <DayPopover
      v-if="popover && popoverGroup"
      :group="popoverGroup"
      :date="popover.date"
      :x="popover.x"
      :y="popover.y"
      :entries="store.entries"
      @toggle="toggleFromPopover"
      @nav="navigatePopover"
      @close="closePopover"
    />

    <GroupDialog
      v-if="dialog"
      :mode="dialog.mode"
      :group="dialog.group"
      @save="onSaveGroup"
      @delete="onDeleteGroup"
      @close="dialog = null"
    />

    <Transition name="toast">
      <div
        v-if="toast"
        :key="toast.id"
        class="toast"
        :class="{ error: toast.tone === 'error' }"
        role="status"
      >
        {{ toast.message }}
      </div>
    </Transition>
  </div>
</template>
