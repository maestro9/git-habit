<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import Icon from './Icon.vue'
import { TIMEFRAMES } from '../utils'

defineProps({
  timeframe: { type: String, required: true },
  periodLabel: { type: String, required: true },
  offset: { type: Number, default: 0 },
  theme: { type: String, required: true },
})

const emit = defineEmits([
  'update:timeframe',
  'prev',
  'next',
  'today',
  'new-group',
  'export',
  'import',
  'toggle-theme',
])

const dataOpen = ref(false)
const dataWrap = ref(null)
const fileInput = ref(null)

function onTimeframeChange(event) {
  emit('update:timeframe', event.target.value)
}

function toggleData() {
  dataOpen.value = !dataOpen.value
}

function onExport() {
  dataOpen.value = false
  emit('export')
}

function onImportClick() {
  dataOpen.value = false
  fileInput.value?.click()
}

function onFileChange(event) {
  const file = event.target.files?.[0]
  if (file) emit('import', file)
  event.target.value = ''
}

function onDocPointerDown(event) {
  if (dataOpen.value && !dataWrap.value?.contains(event.target)) {
    dataOpen.value = false
  }
}

function onKeydown(event) {
  if (event.key === 'Escape') dataOpen.value = false
}

onMounted(() => {
  document.addEventListener('pointerdown', onDocPointerDown)
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocPointerDown)
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <header class="topbar">
    <div class="bar">
      <div class="brand" title="GitHabit">
        <span class="logo" aria-hidden="true">
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none">
            <path
              d="M7 4.5v15M7 12.5h6a4.5 4.5 0 0 0 4.5-4.5V6.5"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
              opacity=".7"
            />
            <circle cx="7" cy="4.5" r="2.4" fill="#93a0ff" />
            <circle cx="7" cy="19.5" r="2.4" fill="#34d399" />
            <circle cx="17.5" cy="6.5" r="2.4" fill="#f472b6" />
          </svg>
        </span>
        <span class="brand-name">GitHabit</span>
      </div>

      <div class="controls">
        <select
          class="select"
          :value="timeframe"
          aria-label="Timeframe"
          @change="onTimeframeChange"
        >
          <option v-for="item in TIMEFRAMES" :key="item.id" :value="item.id">
            {{ item.label }}
          </option>
        </select>

        <div class="period" role="group" aria-label="Period">
          <button
            class="icon-btn"
            type="button"
            title="Previous period"
            aria-label="Previous period"
            @click="emit('prev')"
          >
            <Icon name="chevron-left" :size="15" />
          </button>
          <button
            class="period-label"
            :class="{ shifted: offset !== 0 }"
            type="button"
            :title="offset === 0 ? 'Current period' : 'Jump back to today'"
            @click="emit('today')"
          >
            {{ periodLabel }}
          </button>
          <button
            class="icon-btn"
            type="button"
            title="Next period"
            aria-label="Next period"
            @click="emit('next')"
          >
            <Icon name="chevron-right" :size="15" />
          </button>
        </div>

        <span class="bar-sep" aria-hidden="true" />

        <button
          class="btn primary new-group"
          type="button"
          title="Create a habit group"
          aria-label="Create a habit group"
          @click="emit('new-group')"
        >
          <Icon name="plus" :size="15" :stroke-width="2" />
          <span class="btn-label">New group</span>
        </button>

        <div ref="dataWrap" class="menu-wrap">
          <button
            class="btn data-btn"
            type="button"
            :aria-expanded="dataOpen"
            aria-label="Data"
            title="Import or export data"
            @click="toggleData"
          >
            <Icon name="database" :size="15" />
            <span class="btn-label">Data</span>
            <Icon name="chevron-down" :size="12" />
          </button>
          <div v-if="dataOpen" class="menu" role="menu">
            <button class="menu-item" type="button" role="menuitem" @click="onExport">
              <Icon name="download" :size="14" />
              Export JSON
            </button>
            <button class="menu-item" type="button" role="menuitem" @click="onImportClick">
              <Icon name="upload" :size="14" />
              Import JSON
            </button>
          </div>
          <input
            ref="fileInput"
            class="visually-hidden"
            type="file"
            accept=".json,application/json"
            tabindex="-1"
            aria-hidden="true"
            @change="onFileChange"
          />
        </div>

        <button
          class="icon-btn theme-btn"
          type="button"
          :title="theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'"
          :aria-label="theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'"
          @click="emit('toggle-theme')"
        >
          <Icon :name="theme === 'dark' ? 'sun' : 'moon'" :size="17" />
        </button>
      </div>
    </div>
  </header>
</template>
