<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import Icon from './Icon.vue'
import { formatDayLabel, fromKey } from '../utils'

const props = defineProps({
  group: { type: Object, required: true },
  date: { type: String, required: true },
  x: { type: Number, required: true },
  y: { type: Number, required: true },
  entries: { type: Object, required: true },
})

const emit = defineEmits(['toggle', 'nav', 'close'])

const root = ref(null)
const dateObj = computed(() => fromKey(props.date))
const label = computed(() => formatDayLabel(dateObj.value))
const loggedCount = computed(
  () =>
    props.group.habits.filter((habit) =>
      (props.entries[props.date] || []).includes(habit.id),
    ).length,
)

function isOn(habitId) {
  return (props.entries[props.date] || []).includes(habitId)
}

const position = computed(() => {
  const width = 260
  const pad = 10
  const estimatedHeight = 96 + props.group.habits.length * 38

  let left = props.x + 10
  if (left + width > window.innerWidth - pad) left = props.x - width - 10
  left = Math.max(pad, Math.min(left, window.innerWidth - width - pad))

  let top = props.y + 10
  if (top + estimatedHeight > window.innerHeight - pad) {
    top = props.y - estimatedHeight - 10
  }
  top = Math.max(pad, Math.min(top, window.innerHeight - estimatedHeight - pad))

  return { left: `${left}px`, top: `${top}px` }
})

function close() {
  emit('close')
}

function onDocPointerDown(event) {
  if (root.value && !root.value.contains(event.target)) close()
}

function onKeydown(event) {
  if (event.key === 'Escape') close()
}

function onScroll(event) {
  // Ignore scrolling inside the popover itself (long habit lists).
  if (
    root.value &&
    event.target instanceof Node &&
    root.value.contains(event.target)
  ) {
    return
  }
  close()
}

onMounted(() => {
  document.addEventListener('pointerdown', onDocPointerDown, true)
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('resize', close)
  window.addEventListener('scroll', onScroll, true)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocPointerDown, true)
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('resize', close)
  window.removeEventListener('scroll', onScroll, true)
})
</script>

<template>
  <Teleport to="body">
    <div
      ref="root"
      class="day-pop"
      :style="position"
      role="dialog"
      :aria-label="`Habits for ${label}`"
    >
      <div class="pop-head">
        <div class="pop-heading">
          <div class="pop-date">{{ label }}</div>
          <div class="pop-group">{{ group.title }}</div>
        </div>
        <div class="pop-nav">
          <button
            class="icon-btn"
            type="button"
            title="Previous day"
            aria-label="Previous day"
            @click="emit('nav', -1)"
          >
            <Icon name="chevron-left" :size="13" />
          </button>
          <button
            class="icon-btn"
            type="button"
            title="Next day"
            aria-label="Next day"
            @click="emit('nav', 1)"
          >
            <Icon name="chevron-right" :size="13" />
          </button>
        </div>
      </div>

      <div class="pop-list">
        <button
          v-for="habit in group.habits"
          :key="habit.id"
          type="button"
          class="pop-item"
          :class="{ on: isOn(habit.id) }"
          @click="emit('toggle', habit.id)"
        >
          <span class="pop-swatch" :style="{ background: habit.color }" />
          <span class="pop-name">{{ habit.name }}</span>
          <Icon
            v-if="isOn(habit.id)"
            class="pop-mark on-mark"
            name="check"
            :size="13"
            :stroke-width="2.2"
          />
          <Icon v-else class="pop-mark" name="plus" :size="12" />
        </button>
      </div>

      <div class="pop-foot">
        {{ loggedCount }} of {{ group.habits.length }} logged
      </div>
    </div>
  </Teleport>
</template>
