<script setup lang="ts">
import { inject } from 'vue';
import { features } from '../lib/features';
import { shellKey } from '../lib/keys';

const shell = inject(shellKey)!;
const quick = features.filter((f) => f.quick);
</script>

<template>
  <nav aria-label="Menu cepat">
    <ul class="tiles quick">
      <li v-for="item in quick" :key="item.id">
        <button type="button" class="tile" @click="shell.run(item)">
          <span class="tile-icon"><component :is="item.icon" :size="20" aria-hidden="true" /></span>
          {{ item.label }}
        </button>
      </li>
    </ul>
  </nav>
</template>
