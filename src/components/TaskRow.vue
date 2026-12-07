<script setup lang="ts">
import { computed, inject } from 'vue';
import { Flag } from '@lucide/vue';
import { dueLabel, timeLeft, urgency } from '../lib/dates';
import { now, saveTask } from '../lib/store';
import { openTaskKey } from '../lib/keys';
import type { Task } from '../lib/types';

const props = defineProps<{ task: Task }>();
const openTask = inject(openTaskKey)!;
const level = computed(() => (props.task.done ? 'none' : urgency(props.task.due_at, now.value)));
const meta = computed(() =>
  [
    props.task.course,
    props.task.due_at ? dueLabel(props.task.due_at, now.value) : 'Tanpa deadline',
    props.task.source === 'lms' ? 'LMS' : '',
  ].filter(Boolean),
);
</script>

<template>
  <li class="task" :class="{ done: task.done }">
    <label class="check">
      <input
        type="checkbox"
        :checked="task.done"
        :aria-label="`Tandai selesai: ${task.title}`"
        @change="saveTask({ ...task, done: !task.done })"
      />
    </label>
    <button type="button" class="task-body" @click="openTask(task)">
      <span class="task-title">
        <Flag v-if="task.priority === 1 && !task.done" :size="14" class="flag" role="img" aria-label="Prioritas tinggi" />
        {{ task.title }}
      </span>
      <span class="task-meta">{{ meta.join(' · ') }}</span>
    </button>
    <span v-if="task.due_at && !task.done" class="left" :class="level">{{ timeLeft(task.due_at, now) }}</span>
  </li>
</template>
