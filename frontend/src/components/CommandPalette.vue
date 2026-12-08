<script setup lang="ts">
import { computed, inject, ref, useId, watch } from 'vue';
import { Circle, Search } from '@lucide/vue';
import { features } from '../lib/features';
import { shellKey } from '../lib/keys';
import { dueLabel } from '../lib/dates';
import { now, openTasks } from '../lib/store';

const shell = inject(shellKey)!;
const dialog = ref<HTMLDialogElement>();
const query = ref('');
const active = ref(0);
const id = useId();

const results = computed(() => {
  const q = query.value.trim().toLowerCase();
  const commands = features
    .filter((f) => f.action !== 'search' && `${f.label} ${f.keywords ?? ''}`.toLowerCase().includes(q))
    .map((f) => ({ key: f.id, label: f.label, meta: f.group, icon: f.icon, run: () => shell.run(f) }));
  const tasks = (q ? openTasks().filter((t) => `${t.title} ${t.course}`.toLowerCase().includes(q)) : [])
    .slice(0, 6)
    .map((t) => ({
      key: t.id,
      label: t.title,
      meta: t.due_at ? dueLabel(t.due_at, now.value) : 'Tugas',
      icon: Circle,
      run: () => shell.openTask(t),
    }));
  return [...tasks, ...commands];
});
watch(query, () => (active.value = 0));

function open() {
  query.value = '';
  active.value = 0;
  dialog.value?.showModal();
}

function choose(index: number) {
  const item = results.value[index];
  if (!item) return;
  dialog.value?.close();
  // Tunggu dialog tertutup agar fokus tidak berebut dengan dialog berikutnya.
  setTimeout(item.run);
}

function move(step: number) {
  const n = results.value.length;
  if (!n) return;
  active.value = (active.value + step + n) % n;
  document.getElementById(`${id}-${active.value}`)?.scrollIntoView({ block: 'nearest' });
}

function onBackdrop(event: MouseEvent) {
  if (event.target === dialog.value) dialog.value?.close();
}

defineExpose({ open });
</script>

<template>
  <dialog ref="dialog" class="palette" aria-label="Cari atau jalankan perintah" @click="onBackdrop">
    <div class="palette-inner">
      <div class="palette-input">
        <Search :size="18" aria-hidden="true" />
        <input
          v-model="query"
          autofocus
          role="combobox"
          aria-expanded="true"
          :aria-controls="id"
          :aria-activedescendant="results.length ? `${id}-${active}` : undefined"
          aria-label="Cari tugas atau perintah"
          placeholder="Cari tugas atau perintah"
          autocomplete="off"
          @keydown.down.prevent="move(1)"
          @keydown.up.prevent="move(-1)"
          @keydown.enter.prevent="!$event.isComposing && choose(active)"
        />
      </div>
      <ul :id="id" role="listbox" aria-label="Hasil">
        <li
          v-for="(item, i) in results"
          :id="`${id}-${i}`"
          :key="item.key"
          role="option"
          :aria-selected="i === active"
          @pointermove="active = i"
          @click="choose(i)"
        >
          <component :is="item.icon" :size="18" aria-hidden="true" />
          <span class="grow">{{ item.label }}</span>
          <span class="meta">{{ item.meta }}</span>
        </li>
      </ul>
      <p v-if="!results.length" class="palette-empty">Tidak ada yang cocok.</p>
    </div>
  </dialog>
</template>
