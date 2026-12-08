<script setup lang="ts">
import { computed } from 'vue';
import TaskRow from '../components/TaskRow.vue';
import NextUp from '../components/NextUp.vue';
import QuickMenu from '../components/QuickMenu.vue';
import { addDays, isoDay, longDate, startOfDay } from '../lib/dates';
import { now, openTasks, state } from '../lib/store';

const KINDS = { kuliah: 'Kuliah', belajar: 'Belajar', lain: 'Lainnya' };

const open = computed(openTasks);
// Tugas terlewat tidak boleh menutupi deadline yang masih bisa dikejar.
const next = computed(
  () => open.value.find((t) => t.due_at && new Date(t.due_at) >= now.value) ?? open.value.find((t) => t.due_at),
);
const rest = computed(() => open.value.filter((t) => t !== next.value));
const soon = computed(() => {
  const horizon = addDays(now.value, 3);
  return rest.value.filter((t) => t.due_at && new Date(t.due_at) < horizon);
});
const later = computed(() => rest.value.filter((t) => !soon.value.includes(t)).slice(0, 5));

const week = computed(() => {
  const days = Array.from({ length: 7 }, (_, i) => {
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
  });
  const max = Math.max(3, ...days.map((d) => d.count));
  return days.map((d) => ({ ...d, level: d.count / max }));
});
const weekTotal = computed(() => week.value.reduce((n, d) => n + d.count, 0));

const agenda = computed(() =>
  state.blocks.filter((b) => b.day === isoDay(now.value)).sort((a, b) => a.starts.localeCompare(b.starts)),
);
const clock = computed(() => now.value.toTimeString().slice(0, 5));
</script>

<template>
  <header class="home-head">
    <h1>{{ longDate.format(now) }}</h1>
    <p>{{ weekTotal }} deadline minggu ini, {{ agenda.length }} jadwal hari ini</p>
  </header>

  <div class="home">
    <div class="stack">
      <NextUp :task="next" />
      <QuickMenu />
      <section v-if="soon.length" aria-labelledby="soon-title">
        <h2 id="soon-title">Dalam 3 hari</h2>
        <ul class="list">
          <TaskRow v-for="task in soon" :key="task.id" :task="task" />
        </ul>
      </section>
      <section v-if="later.length" aria-labelledby="later-title">
        <h2 id="later-title">Berikutnya</h2>
        <ul class="list">
          <TaskRow v-for="task in later" :key="task.id" :task="task" />
        </ul>
      </section>
    </div>

    <div class="stack">
      <section class="panel" aria-labelledby="week-title">
        <h2 id="week-title">Beban 7 hari</h2>
        <ol class="week">
          <li v-for="(day, i) in week" :key="day.key" :class="{ today: i === 0 }">
            <span class="count" aria-hidden="true">{{ day.count || '' }}</span>
            <span class="bar" aria-hidden="true"><i :style="{ blockSize: `${day.level * 100}%` }" /></span>
            <span aria-hidden="true">{{ day.name }}</span>
            <strong aria-hidden="true">{{ day.date }}</strong>
            <span class="sr-only">{{ day.full }}: {{ day.count }} deadline</span>
          </li>
        </ol>
      </section>

      <section class="panel" aria-labelledby="agenda-title">
        <h2 id="agenda-title">Jadwal hari ini</h2>
        <ol v-if="agenda.length" class="timeline">
          <li v-for="block in agenda" :key="block.id" :class="{ past: block.ends <= clock, current: block.starts <= clock && clock < block.ends }">
            <span class="time">{{ block.starts }}–{{ block.ends }}</span>
            <span class="task-title">{{ block.title }}</span>
            <span class="task-meta">{{ [KINDS[block.kind], block.location].filter(Boolean).join(' · ') }}</span>
          </li>
        </ol>
        <p v-else class="muted">Kosong. <RouterLink to="/jadwal">Atur jadwal</RouterLink></p>
      </section>
    </div>
  </div>
</template>
