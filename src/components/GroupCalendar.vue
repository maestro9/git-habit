<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import Icon from './Icon.vue'
import {
  WEEKDAY_LETTERS,
  WEEKDAY_NAMES,
  formatDayLabel,
  stripeFill,
  toKey,
} from '../utils'

const props = defineProps({
  group: { type: Object, required: true },
  period: { type: Object, required: true },
  months: { type: Array, required: true },
  entries: { type: Object, required: true },
  dragging: { type: Boolean, default: false },
  dropPosition: { type: String, default: null },
})

const emit = defineEmits([
  'pick',
  'edit',
  'drag-start',
  'drag-over',
  'drop',
  'drag-end',
  'move',
])

const hover = ref(null)
const cardEl = ref(null)
const scrollEl = ref(null)
const todayKey = toKey(new Date())

function scrollToLatest() {
  nextTick(() => {
    const el = scrollEl.value
    if (!el) return
    el.scrollLeft = el.scrollWidth
  })
}

onMounted(scrollToLatest)
watch(() => props.period, scrollToLatest)

const cells = computed(() => {
  const list = []
  props.period.columns.forEach((column, weekIndex) => {
    column.days.forEach((day, dayIndex) => {
      const inRange = day >= props.period.start && day <= props.period.end
      const key = toKey(day)
      const entryIds = inRange ? props.entries[key] : null
      const habits = entryIds
        ? props.group.habits.filter((habit) => entryIds.includes(habit.id))
        : []
      const colors = habits.map((habit) => habit.color)
      list.push({
        key,
        day,
        weekIndex,
        dayIndex,
        inRange,
        isToday: inRange && key === todayKey,
        habits,
        fill: inRange && colors.length ? stripeFill(colors) : null,
      })
    })
  })
  return list
})

const total = computed(() => {
  let count = 0
  for (const column of props.period.columns) {
    for (const day of column.days) {
      if (day < props.period.start || day > props.period.end) continue
      const entryIds = props.entries[toKey(day)]
      if (!entryIds) continue
      for (const habit of props.group.habits) {
        if (entryIds.includes(habit.id)) count += 1
      }
    }
  }
  return count
})

const totalLabel = computed(
  () => `${total.value} ${total.value === 1 ? 'entry' : 'entries'}`,
)

const calendarStyle = computed(() => ({ '--weeks': props.period.columns.length }))

function cellStyle(cell) {
  const style = {
    gridColumn: String(cell.weekIndex + 2),
    gridRow: String(cell.dayIndex + 2),
  }
  if (cell.fill) style.background = cell.fill
  return style
}

function onMove(event, cell) {
  if (!cell.inRange || event.pointerType === 'touch') return
  const rect = event.currentTarget.getBoundingClientRect()
  const above = rect.top > 80
  hover.value = {
    label: formatDayLabel(cell.day),
    habits: cell.habits,
    x: event.clientX,
    top: above ? rect.top - 8 : rect.bottom + 8,
    below: !above,
  }
}

function onLeave() {
  hover.value = null
}

function onClick(event, cell) {
  if (!cell.inRange) return
  hover.value = null
  emit('pick', {
    group: props.group,
    date: cell.day,
    x: event.clientX,
    y: event.clientY,
  })
}

/* ------------------------------------------------------------ reordering --- */

function onDragStart(event) {
  event.dataTransfer.effectAllowed = 'move'
  event.dataTransfer.setData('text/plain', props.group.id)
  if (cardEl.value) {
    event.dataTransfer.setDragImage(cardEl.value, 28, 24)
  }
  emit('drag-start', props.group)
}

function onDragOver(event) {
  if (props.dragging) return
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
  const rect = cardEl.value.getBoundingClientRect()
  const position =
    event.clientY < rect.top + rect.height / 2 ? 'before' : 'after'
  if (props.dropPosition === position) return
  emit('drag-over', { group: props.group, position })
}

function onDrop(event) {
  const rect = cardEl.value.getBoundingClientRect()
  emit('drop', {
    group: props.group,
    position: event.clientY < rect.top + rect.height / 2 ? 'before' : 'after',
  })
}

function onDragEnd() {
  emit('drag-end')
}

function onHandleKeydown(event) {
  if (event.key === 'ArrowUp') {
    event.preventDefault()
    emit('move', { group: props.group, delta: -1 })
  } else if (event.key === 'ArrowDown') {
    event.preventDefault()
    emit('move', { group: props.group, delta: 1 })
  }
}

const tipStyle = computed(() => {
  if (!hover.value) return {}
  const padding = 130
  const x = Math.min(
    Math.max(hover.value.x, padding),
    Math.max(padding, window.innerWidth - padding),
  )
  return {
    left: `${x}px`,
    top: `${hover.value.top}px`,
    transform: hover.value.below
      ? 'translate(-50%, 0)'
      : 'translate(-50%, -100%)',
  }
})
</script>

<template>
  <article
    ref="cardEl"
    class="group-card"
    :class="{
      dragging,
      'drop-before': dropPosition === 'before',
      'drop-after': dropPosition === 'after',
    }"
    @dragover.prevent="onDragOver"
    @drop.prevent="onDrop"
  >
    <header class="group-head">
      <div class="group-heading">
        <div class="group-title-row">
          <h2 class="group-title" :title="group.title">{{ group.title }}</h2>
          <button
            class="drag-handle"
            type="button"
            draggable="true"
            title="Drag to reorder group"
            aria-label="Drag to reorder group. Use Up and Down arrow keys to move."
            @dragstart="onDragStart"
            @dragend="onDragEnd"
            @keydown="onHandleKeydown"
          >
            <Icon name="grip" :size="14" />
          </button>
          <button
            class="icon-btn edit-btn"
            type="button"
            :aria-label="`Edit ${group.title}`"
            title="Edit group"
            @click="emit('edit', group)"
          >
            <Icon name="pencil" :size="14" />
          </button>
        </div>
      </div>
      <span class="group-stat">{{ totalLabel }}</span>
    </header>

    <div ref="scrollEl" class="calendar-scroll">
      <div class="calendar" :style="calendarStyle">
        <span
          v-for="segment in months"
          :key="segment.start"
          class="month-label"
          :style="{
            gridColumn: `${segment.start + 2} / span ${segment.span}`,
          }"
        >
          {{ segment.label }}
        </span>

        <span
          v-for="(letter, index) in WEEKDAY_LETTERS"
          :key="`weekday-${index}`"
          class="weekday-label"
          :style="{ gridRow: String(index + 2) }"
          :title="WEEKDAY_NAMES[index]"
        >
          {{ letter }}
        </span>

        <div
          v-for="cell in cells"
          :key="cell.key"
          class="day-cell"
          :class="{
            outside: !cell.inRange,
            logged: cell.habits.length,
            today: cell.isToday,
          }"
          :style="cellStyle(cell)"
          @pointermove="onMove($event, cell)"
          @pointerleave="onLeave"
          @click="onClick($event, cell)"
        />
      </div>
    </div>

    <div class="legend">
      <span v-for="habit in group.habits" :key="habit.id" class="legend-item">
        <span class="legend-dot" :style="{ background: habit.color }" />
        <span>{{ habit.name }}</span>
      </span>
    </div>

    <Teleport to="body">
      <div v-if="hover" class="day-tip" :style="tipStyle">
        <div class="tip-date">{{ hover.label }}</div>
        <div v-if="hover.habits.length" class="tip-habits">
          <span v-for="habit in hover.habits" :key="habit.id" class="tip-habit">
            <span class="tip-dot" :style="{ background: habit.color }" />
            {{ habit.name }}
          </span>
        </div>
        <div v-else class="tip-empty">No habits</div>
      </div>
    </Teleport>
  </article>
</template>
