<script setup lang="ts">
import { computed } from 'vue';
import TaskRow from '../components/TaskRow.vue';
import { addDays, isoDay, longDate, startOfDay } from '../lib/dates';
import { now, openTasks, state } from '../lib/store';

const KINDS = { kuliah: 'Kuliah', belajar: 'Belajar', lain: 'Lainnya' };

const open = computed(openTasks);
const focus = computed(() => {
  const horizon = addDays(now.value, 3);
  return open.value.filter((t) => t.due_at && new Date(t.due_at) < horizon);
});
const later = computed(() => open.value.filter((t) => !focus.value.includes(t)).slice(0, 5));

const week = computed(() =>
  Array.from({ length: 7 }, (_, i) => {
    const from = addDays(now.value, i);
    const to = addDays(now.value, i + 1);
    const count = open.value.filter((t) => t.due_at && new Date(t.due_at) >= from && new Date(t.due_at) < to).length;
    return {
      key: startOfDay(from).getTime(),
      name: from.toLocaleDateString('id-ID', { weekday: 'short' }),
      date: from.getDate(),
      full: longDate.format(from),
      count,
    };
  }),
);

const agenda = computed(() =>
  state.blocks.filter((b) => b.day === isoDay(now.value)).sort((a, b) => a.starts.localeCompare(b.starts)),
);
const clock = computed(() => now.value.toTimeString().slice(0, 5));
</script>

<template>
  <p class="subtitle">{{ longDate.format(now) }}</p>

  <section aria-labelledby="week-title" class="week-section">
    <h2 id="week-title">Deadline 7 hari ke depan</h2>
    <ol class="week">
      <li v-for="(day, i) in week" :key="day.key" :class="{ today: i === 0, busy: day.count }">
        <span aria-hidden="true">{{ day.name }}</span>
        <strong aria-hidden="true">{{ day.date }}</strong>
        <span class="count" aria-hidden="true">{{ day.count || '–' }}</span>
        <span class="sr-only">{{ day.full }}: {{ day.count }} deadline</span>
      </li>
    </ol>
  </section>

  <div class="columns">
    <div>
      <section aria-labelledby="focus-title">
        <h2 id="focus-title">Perlu dikerjakan</h2>
        <ul v-if="focus.length" class="list">
          <TaskRow v-for="task in focus" :key="task.id" :task="task" />
        </ul>
        <p v-else class="empty">Tidak ada deadline dalam 3 hari. Waktu yang pas untuk mencicil tugas berikutnya.</p>
      </section>
      <section v-if="later.length" aria-labelledby="later-title">
        <h2 id="later-title">Berikutnya</h2>
        <ul class="list">
          <TaskRow v-for="task in later" :key="task.id" :task="task" />
        </ul>
      </section>
    </div>

    <section aria-labelledby="agenda-title">
      <h2 id="agenda-title">Jadwal hari ini</h2>
      <ul v-if="agenda.length" class="list">
        <li v-for="block in agenda" :key="block.id" class="slot" :class="{ past: block.ends <= clock }">
          <span class="time">{{ block.starts }}<br />{{ block.ends }}</span>
          <span>
            <span class="task-title">{{ block.title }}</span>
            <span class="task-meta">{{ [KINDS[block.kind], block.location].filter(Boolean).join(' · ') }}</span>
          </span>
        </li>
      </ul>
      <p v-else class="empty">Belum ada jadwal hari ini. <RouterLink to="/jadwal">Atur jadwal</RouterLink></p>
    </section>
  </div>
</template>
