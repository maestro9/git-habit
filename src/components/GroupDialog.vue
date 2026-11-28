<script setup>
import { nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import Icon from './Icon.vue'
import { nextColor, uid } from '../utils'

const props = defineProps({
  mode: { type: String, default: 'create' },
  group: { type: Object, default: null },
})

const emit = defineEmits(['save', 'delete', 'close'])

const titleInput = ref(null)
const error = ref('')
const confirmDelete = ref(false)

const draft = reactive({
  id: props.group?.id || uid('grp'),
  title: props.group?.title || '',
  habits:
    props.group?.habits?.length
      ? props.group.habits.map((habit) => ({ ...habit }))
      : [{ id: uid('hab'), name: '', color: nextColor() }],
})

function addHabit() {
  draft.habits.push({
    id: uid('hab'),
    name: '',
    color: nextColor(draft.habits.map((habit) => habit.color)),
  })
  nextTick(() => {
    const inputs = document.querySelectorAll('.habit-name')
    inputs[inputs.length - 1]?.focus()
  })
}

function removeHabit(index) {
  if (draft.habits.length === 1) {
    draft.habits[0].name = ''
    titleInput.value?.focus()
    return
  }
  draft.habits.splice(index, 1)
}

function save() {
  const title = draft.title.trim()
  const habits = draft.habits
    .map((habit) => ({
      id: habit.id,
      name: habit.name.trim(),
      color: habit.color,
    }))
    .filter((habit) => habit.name)

  if (!title) {
    error.value = 'Give your group a title.'
    titleInput.value?.focus()
    return
  }
  if (!habits.length) {
    error.value = 'Add at least one habit with a name.'
    return
  }

  emit('save', { id: draft.id, title, habits })
}

function requestDelete() {
  if (!confirmDelete.value) {
    confirmDelete.value = true
    return
  }
  emit('delete')
}

function onKeydown(event) {
  if (event.key === 'Escape') emit('close')
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  nextTick(() => {
    titleInput.value?.focus()
    titleInput.value?.select()
  })
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <Teleport to="body">
    <div class="modal-backdrop" @click.self="emit('close')">
      <form
        class="modal"
        role="dialog"
        aria-modal="true"
        :aria-label="mode === 'edit' ? 'Edit habit group' : 'New habit group'"
        @submit.prevent="save"
      >
        <div class="modal-head">
          <div>
            <h2>{{ mode === 'edit' ? 'Edit group' : 'New habit group' }}</h2>
            <p class="modal-sub">
              {{
                mode === 'edit'
                  ? 'Rename it, adjust colors, or add and remove habits.'
                  : 'Name the group and add the habits you want to track.'
              }}
            </p>
          </div>
          <button
            class="icon-btn modal-close"
            type="button"
            title="Close"
            aria-label="Close"
            @click="emit('close')"
          >
            <Icon name="x" :size="15" />
          </button>
        </div>

        <label class="field-label" for="group-title">Group title</label>
        <input
          id="group-title"
          ref="titleInput"
          v-model="draft.title"
          class="input title-input"
          type="text"
          placeholder="e.g. Health"
          maxlength="80"
          autocomplete="off"
        />

        <div class="field-label habits-label">Habits</div>
        <div class="habits">
          <div
            v-for="(habit, index) in draft.habits"
            :key="habit.id"
            class="habit-row"
          >
            <label
              class="color-pick"
              :style="{ background: habit.color }"
              :title="`Choose a color for ${habit.name || 'this habit'}`"
            >
              <input
                v-model="habit.color"
                type="color"
                :aria-label="`Color for ${habit.name || 'habit ' + (index + 1)}`"
              />
            </label>
            <input
              v-model="habit.name"
              class="input habit-name"
              type="text"
              :placeholder="index === 0 ? 'Habit name' : 'Another habit'"
              maxlength="60"
              autocomplete="off"
            />
            <button
              class="icon-btn remove-habit"
              type="button"
              title="Remove habit"
              aria-label="Remove habit"
              @click="removeHabit(index)"
            >
              <Icon name="trash" :size="13" />
            </button>
          </div>
        </div>

        <button class="add-habit" type="button" @click="addHabit">
          <Icon name="plus" :size="13" />
          Add habit
        </button>

        <p v-if="error" class="modal-error">{{ error }}</p>

        <div class="modal-actions">
          <button
            v-if="mode === 'edit'"
            class="btn danger-btn"
            :class="{ confirming: confirmDelete }"
            type="button"
            @click="requestDelete"
          >
            <Icon name="trash" :size="13" />
            {{ confirmDelete ? 'Confirm delete' : 'Delete group' }}
          </button>
          <div class="modal-actions-right">
            <button class="btn" type="button" @click="emit('close')">
              Cancel
            </button>
            <button class="btn primary" type="submit">Save</button>
          </div>
        </div>
      </form>
    </div>
  </Teleport>
</template>
