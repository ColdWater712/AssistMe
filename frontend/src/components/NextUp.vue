<script setup lang="ts">
import { computed, inject } from 'vue';
import { Check } from '@lucide/vue';
import { dueLabel, timeLeft } from '../lib/dates';
import { now, saveTask } from '../lib/store';
import { shellKey } from '../lib/keys';
import type { Task } from '../lib/types';

const props = defineProps<{ task?: Task }>();
const shell = inject(shellKey)!;

// "22 jam lagi" menjadi angka besar "22" dengan keterangan "jam lagi".
const count = computed(() => {
  const words = timeLeft(props.task!.due_at!, now.value).split(' ');
  return words[0] === 'Lewat'
    ? { value: words[1], unit: `${words[2]} terlewat` }
    : { value: words[0], unit: words.slice(1).join(' ') };
});
</script>

<template>
  <section class="next" aria-label="Deadline terdekat">
    <template v-if="task">
      <p class="next-count">
        <strong>{{ count.value }}</strong>
        <span>{{ count.unit }}</span>
      </p>
      <div class="next-body">
        <h2>{{ task.title }}</h2>
        <p>{{ [task.course, dueLabel(task.due_at!, now)].filter(Boolean).join(' · ') }}</p>
        <div class="row">
          <button type="button" class="button primary" @click="saveTask({ ...task, done: true })">
            <Check :size="18" aria-hidden="true" /> Selesai
          </button>
          <button type="button" class="button ghost" @click="shell.openTask(task)">Detail</button>
        </div>
      </div>
    </template>
    <div v-else class="next-body">
      <h2>Tidak ada deadline</h2>
      <p>Belum ada tugas bertenggat. Tambah satu, atau impor dari LMS.</p>
      <div class="row">
        <button type="button" class="button primary" @click="shell.openTask()">Tugas baru</button>
      </div>
    </div>
  </section>
</template>
