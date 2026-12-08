<script setup lang="ts">
import { computed, nextTick, reactive, ref } from 'vue';
import AppDialog from './AppDialog.vue';
import { removeTask, saveTask } from '../lib/store';
import { toLocalInput } from '../lib/dates';
import type { Priority, Task } from '../lib/types';

const dialog = ref<InstanceType<typeof AppDialog>>();
const existing = ref<Task>();
const confirming = ref(false);
const form = reactive({ title: '', course: '', due: '', priority: 2 as Priority, notes: '' });
const fromLms = computed(() => existing.value?.source === 'lms');

async function open(task?: Task) {
  existing.value = task;
  confirming.value = false;
  Object.assign(form, {
    title: task?.title ?? '',
    course: task?.course ?? '',
    due: toLocalInput(task?.due_at ?? null),
    priority: task?.priority ?? 2,
    notes: task?.notes ?? '',
  });
  await nextTick();
  dialog.value?.open();
}

function submit() {
  const old = existing.value;
  if (!form.title.trim()) return;
  saveTask({
    id: old?.id ?? crypto.randomUUID(),
    done: old?.done ?? false,
    source: old?.source ?? 'manual',
    source_uid: old?.source_uid ?? null,
    title: form.title.trim(),
    course: form.course.trim(),
    // Deadline LMS dipertahankan persis; input hanya sampai menit.
    due_at: fromLms.value ? old!.due_at : form.due ? new Date(form.due).toISOString() : null,
    priority: form.priority,
    notes: form.notes.trim(),
  });
  dialog.value?.close();
}

function remove() {
  if (!confirming.value) {
    confirming.value = true;
    return;
  }
  removeTask(existing.value!.id);
  dialog.value?.close();
}

defineExpose({ open });
</script>

<template>
  <AppDialog ref="dialog" :title="existing ? 'Ubah tugas' : 'Tugas baru'">
    <form class="form" @submit.prevent="submit">
      <p v-if="fromLms" class="hint">
        Judul, mata kuliah, dan deadline mengikuti LMS. Prioritas dan catatan bisa kamu ubah.
      </p>
      <label>Judul
        <input v-model="form.title" required maxlength="300" autocomplete="off" :readonly="fromLms" :autofocus="!existing" />
      </label>
      <label>Mata kuliah atau kategori
        <input v-model="form.course" maxlength="200" :readonly="fromLms" />
      </label>
      <div class="pair">
        <label>Deadline
          <input v-model="form.due" type="datetime-local" :readonly="fromLms" />
        </label>
        <label>Prioritas
          <select v-model.number="form.priority">
            <option :value="1">Tinggi</option>
            <option :value="2">Sedang</option>
            <option :value="3">Rendah</option>
          </select>
        </label>
      </div>
      <label>Catatan
        <textarea v-model="form.notes" rows="3" maxlength="4000" />
      </label>
      <p v-if="confirming && fromLms" class="hint" role="alert">
        Tugas LMS akan muncul lagi saat sinkronisasi. Tandai selesai bila ingin menyembunyikannya.
      </p>
      <footer>
        <button v-if="existing" type="button" class="button danger" @click="remove">
          {{ confirming ? 'Ya, hapus' : 'Hapus' }}
        </button>
        <button type="submit" class="button primary push">Simpan</button>
      </footer>
    </form>
  </AppDialog>
</template>
