<script setup lang="ts">
import { computed, nextTick, reactive, ref } from 'vue';
import AppDialog from './AppDialog.vue';
import { removeBlock, saveBlock } from '../lib/store';
import { DAY_NAMES } from '../lib/dates';
import type { Block, BlockKind } from '../lib/types';

const dialog = ref<InstanceType<typeof AppDialog>>();
const existing = ref<Block>();
const confirming = ref(false);
const form = reactive({ title: '', day: 1, starts: '08:00', ends: '09:00', location: '', kind: 'kuliah' as BlockKind });
const badTime = computed(() => form.ends <= form.starts);

async function open(day: number, block?: Block) {
  existing.value = block;
  confirming.value = false;
  Object.assign(form, block ?? { title: '', day, starts: '08:00', ends: '09:00', location: '', kind: 'kuliah' });
  await nextTick();
  dialog.value?.open();
}

function submit() {
  if (!form.title.trim() || badTime.value) return;
  saveBlock({
    id: existing.value?.id ?? crypto.randomUUID(),
    title: form.title.trim(),
    day: form.day,
    starts: form.starts,
    ends: form.ends,
    location: form.location.trim(),
    kind: form.kind,
  });
  dialog.value?.close();
}

function remove() {
  if (!confirming.value) {
    confirming.value = true;
    return;
  }
  removeBlock(existing.value!.id);
  dialog.value?.close();
}

defineExpose({ open });
</script>

<template>
  <AppDialog ref="dialog" :title="existing ? 'Ubah jadwal' : 'Jadwal baru'">
    <form class="form" @submit.prevent="submit">
      <label>Nama kegiatan
        <input v-model="form.title" required maxlength="200" autocomplete="off" :autofocus="!existing" />
      </label>
      <div class="pair">
        <label>Hari
          <select v-model.number="form.day">
            <option v-for="(name, i) in DAY_NAMES" :key="name" :value="i + 1">{{ name }}</option>
          </select>
        </label>
        <label>Jenis
          <select v-model="form.kind">
            <option value="kuliah">Kuliah</option>
            <option value="belajar">Belajar</option>
            <option value="lain">Lainnya</option>
          </select>
        </label>
      </div>
      <div class="pair">
        <label>Mulai <input v-model="form.starts" type="time" required /></label>
        <label>Selesai <input v-model="form.ends" type="time" required :aria-invalid="badTime" /></label>
      </div>
      <p v-if="badTime" class="error" role="alert">Jam selesai harus setelah jam mulai.</p>
      <label>Tempat <input v-model="form.location" maxlength="200" /></label>
      <footer>
        <button v-if="existing" type="button" class="button danger" @click="remove">
          {{ confirming ? 'Ya, hapus' : 'Hapus' }}
        </button>
        <button type="submit" class="button primary push" :disabled="badTime">Simpan</button>
      </footer>
    </form>
  </AppDialog>
</template>
