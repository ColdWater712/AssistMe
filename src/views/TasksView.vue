<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import TaskRow from '../components/TaskRow.vue';
import { openTasks, state } from '../lib/store';

type Filter = 'open' | 'lms' | 'done';
const route = useRoute();
const router = useRouter();
// Saringan disimpan di URL agar menu cepat bisa langsung membukanya.
const filter = computed<Filter>({
  get: () => (route.query.saring === 'lms' ? 'lms' : route.query.saring === 'selesai' ? 'done' : 'open'),
  set: (v) => router.replace({ query: v === 'open' ? {} : { saring: v === 'done' ? 'selesai' : v } }),
});
const query = ref('');
const filters: { value: Filter; label: string }[] = [
  { value: 'open', label: 'Belum selesai' },
  { value: 'lms', label: 'Dari LMS' },
  { value: 'done', label: 'Selesai' },
];

const shown = computed(() => {
  const base =
    filter.value === 'done'
      ? state.tasks.filter((t) => t.done).sort((a, b) => (b.due_at ?? '').localeCompare(a.due_at ?? ''))
      : openTasks().filter((t) => filter.value === 'open' || t.source === 'lms');
  const q = query.value.trim().toLowerCase();
  return q ? base.filter((t) => `${t.title} ${t.course}`.toLowerCase().includes(q)) : base;
});
</script>

<template>
  <div class="toolbar">
    <fieldset class="segmented">
      <legend class="sr-only">Saring tugas</legend>
      <label v-for="item in filters" :key="item.value">
        <input v-model="filter" type="radio" name="filter" :value="item.value" />
        <span>{{ item.label }}</span>
      </label>
    </fieldset>
    <input v-model="query" type="search" class="search" placeholder="Cari tugas" aria-label="Cari tugas" />
  </div>

  <ul v-if="shown.length" class="list">
    <TaskRow v-for="task in shown" :key="task.id" :task="task" />
  </ul>
  <p v-else-if="query" class="empty">Tidak ada tugas yang cocok dengan "{{ query }}".</p>
  <p v-else-if="filter === 'lms'" class="empty">Belum ada tugas dari LMS. <RouterLink to="/pengaturan">Hubungkan kalender LMS</RouterLink></p>
  <p v-else-if="filter === 'done'" class="empty">Tugas yang kamu centang akan muncul di sini.</p>
  <p v-else class="empty">Semua beres. Tambah tugas lewat tombol tambah.</p>
</template>
