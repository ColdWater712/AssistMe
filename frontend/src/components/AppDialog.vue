<script setup lang="ts">
import { ref, useId } from 'vue';
import { X } from '@lucide/vue';

defineProps<{ title: string }>();
const id = useId();
const el = ref<HTMLDialogElement>();
defineExpose({ open: () => el.value?.showModal(), close: () => el.value?.close() });
</script>

<template>
  <dialog ref="el" class="dialog" :aria-labelledby="id">
    <header>
      <h1 :id="id">{{ title }}</h1>
      <button type="button" class="button icon" aria-label="Tutup" @click="el?.close()">
        <X :size="20" aria-hidden="true" />
      </button>
    </header>
    <slot />
  </dialog>
</template>
