<script setup lang="ts">
import { inject, ref } from 'vue';
import { X } from '@lucide/vue';
import { type Feature, features, groups } from '../lib/features';
import { shellKey } from '../lib/keys';

const shell = inject(shellKey)!;
const dialog = ref<HTMLDialogElement>();

function choose(item: Feature) {
  dialog.value?.close();
  setTimeout(() => shell.run(item));
}

function onBackdrop(event: MouseEvent) {
  if (event.target === dialog.value) dialog.value?.close();
}

defineExpose({ open: () => dialog.value?.showModal() });
</script>

<template>
  <dialog ref="dialog" class="sheet" aria-label="Semua menu" @click="onBackdrop">
    <div class="sheet-inner">
      <header>
        <h1>Semua menu</h1>
        <button type="button" class="button icon" aria-label="Tutup" @click="dialog?.close()">
          <X :size="20" aria-hidden="true" />
        </button>
      </header>
      <section v-for="group in groups" :key="group">
        <h2>{{ group }}</h2>
        <ul class="tiles">
          <li v-for="item in features.filter((f) => f.group === group)" :key="item.id">
            <button type="button" class="tile" @click="choose(item)">
              <span class="tile-icon"><component :is="item.icon" :size="20" aria-hidden="true" /></span>
              {{ item.label }}
            </button>
          </li>
        </ul>
      </section>
    </div>
  </dialog>
</template>
