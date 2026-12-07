<script setup lang="ts">
import { computed, provide, ref } from 'vue';
import { useRoute } from 'vue-router';
import { CalendarDays, Check, ListChecks, MessageSquare, Plus, Settings, Sun } from '@lucide/vue';
import TaskDialog from './components/TaskDialog.vue';
import LoginView from './views/LoginView.vue';
import { isDemo, state } from './lib/store';
import { openTaskKey } from './lib/keys';
import type { Task } from './lib/types';

const route = useRoute();
const dialog = ref<InstanceType<typeof TaskDialog>>();
const openTask = (task?: Task) => dialog.value?.open(task);
provide(openTaskKey, openTask);

const needsLogin = computed(() => !isDemo && !state.session);
const links = [
  { to: '/', label: 'Hari ini', icon: Sun },
  { to: '/tugas', label: 'Tugas', icon: ListChecks },
  { to: '/jadwal', label: 'Jadwal', icon: CalendarDays },
  { to: '/asisten', label: 'Asisten', icon: MessageSquare },
];
</script>

<template>
  <p v-if="!state.ready" class="boot" role="status">Memuat data</p>
  <LoginView v-else-if="needsLogin" />
  <div v-else class="shell">
    <header class="topbar">
      <RouterLink to="/" class="brand">
        <span class="brand-mark"><Check :size="16" :stroke-width="3" aria-hidden="true" /></span>
        AssistMe
      </RouterLink>
      <div class="topbar-actions">
        <button type="button" class="button primary" aria-label="Tambah tugas" @click="openTask()">
          <Plus :size="18" aria-hidden="true" /> Tugas
        </button>
        <RouterLink to="/pengaturan" class="button icon" aria-label="Pengaturan">
          <Settings :size="20" aria-hidden="true" />
        </RouterLink>
      </div>
    </header>

    <nav class="nav" aria-label="Utama">
      <RouterLink v-for="link in links" :key="link.to" :to="link.to">
        <component :is="link.icon" :size="20" aria-hidden="true" />
        <span>{{ link.label }}</span>
      </RouterLink>
    </nav>

    <main class="main">
      <p v-if="isDemo" class="notice">
        Mode contoh: data hanya tersimpan di browser ini.
        <RouterLink to="/pengaturan">Selengkapnya</RouterLink>
      </p>
      <p v-if="state.error" class="notice danger" role="alert">
        {{ state.error }}
        <button type="button" class="link" @click="state.error = ''">Tutup</button>
      </p>
      <h1 class="page-title">{{ route.meta.title }}</h1>
      <RouterView />
    </main>

    <TaskDialog ref="dialog" />
  </div>
</template>
