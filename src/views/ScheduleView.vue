<script setup lang="ts">
import { computed, ref } from 'vue';
import { Plus } from '@lucide/vue';
import BlockDialog from '../components/BlockDialog.vue';
import { DAY_NAMES, isoDay } from '../lib/dates';
import { now, state } from '../lib/store';

const dialog = ref<InstanceType<typeof BlockDialog>>();
const today = computed(() => isoDay(now.value));
const days = computed(() =>
  DAY_NAMES.map((name, i) => ({
    name,
    day: i + 1,
    blocks: state.blocks.filter((b) => b.day === i + 1).sort((a, b) => a.starts.localeCompare(b.starts)),
  })),
);
</script>

<template>
  <p class="subtitle">Jadwal mingguan yang berulang untuk kuliah dan waktu belajar</p>
  <div class="timetable">
    <section v-for="d in days" :key="d.day" :class="{ today: d.day === today }" :aria-label="d.name">
      <header>
        <h2>{{ d.name }}<span v-if="d.day === today" class="sr-only"> (hari ini)</span></h2>
        <button type="button" class="button icon" :aria-label="`Tambah jadwal ${d.name}`" @click="dialog?.open(d.day)">
          <Plus :size="18" aria-hidden="true" />
        </button>
      </header>
      <ul>
        <li v-for="block in d.blocks" :key="block.id">
          <button type="button" class="block" :class="block.kind" @click="dialog?.open(d.day, block)">
            <span class="time">{{ block.starts }}–{{ block.ends }}</span>
            <span class="task-title">{{ block.title }}</span>
            <span v-if="block.location" class="task-meta">{{ block.location }}</span>
          </button>
        </li>
      </ul>
    </section>
  </div>
  <BlockDialog ref="dialog" />
</template>
