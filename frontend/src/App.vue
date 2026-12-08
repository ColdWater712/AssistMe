<script setup lang="ts">
import { computed, onMounted, onUnmounted, provide, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Check, LayoutGrid, Plus, Search, Settings } from '@lucide/vue';
import TaskDialog from './components/TaskDialog.vue';
import BlockDialog from './components/BlockDialog.vue';
import CommandPalette from './components/CommandPalette.vue';
import MenuSheet from './components/MenuSheet.vue';
import LoginView from './views/LoginView.vue';
import { isDemo, now, openTasks, state } from './lib/store';
import { type Feature, feature, features } from './lib/features';
import { shellKey, type Shell } from './lib/keys';
import { isoDay } from './lib/dates';

const route = useRoute();
const router = useRouter();
const taskDialog = ref<InstanceType<typeof TaskDialog>>();
const blockDialog = ref<InstanceType<typeof BlockDialog>>();
const palette = ref<InstanceType<typeof CommandPalette>>();
const menu = ref<InstanceType<typeof MenuSheet>>();

const shell: Shell = {
  openTask: (task) => taskDialog.value?.open(task),
  openBlock: (day, block) => blockDialog.value?.open(day, block),
  run(item: Feature) {
    if (item.to) router.push(item.to);
    else if (item.action === 'newTask') shell.openTask();
    else if (item.action === 'newBlock') shell.openBlock(isoDay(now.value));
    else palette.value?.open();
  },
};
provide(shellKey, shell);

function onKey(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !document.querySelector('dialog[open]')) {
    event.preventDefault();
    palette.value?.open();
  }
}
onMounted(() => addEventListener('keydown', onKey));
onUnmounted(() => removeEventListener('keydown', onKey));

const needsLogin = computed(() => !isDemo && !state.session);
const pages = features.filter((f) => f.group === 'Halaman' && f.id !== 'settings');
const dueSoon = computed(() => {
  const limit = now.value.getTime() + 3 * 86_400_000;
  return openTasks().filter((t) => t.due_at && new Date(t.due_at).getTime() < limit).length;
});
const tabs = [feature('home'), feature('tasks'), feature('schedule')];
</script>

<template>
  <p v-if="!state.ready" class="boot" role="status">Memuat data</p>
  <LoginView v-else-if="needsLogin" />
  <div v-else class="shell">
    <header class="topbar">
      <RouterLink to="/" class="brand">
        <span class="brand-mark"><Check :size="15" :stroke-width="3" aria-hidden="true" /></span>
        AssistMe
      </RouterLink>
      <button type="button" class="searchbar" @click="palette?.open()">
        <Search :size="16" aria-hidden="true" />
        <span>Cari tugas atau perintah</span>
        <kbd>Ctrl K</kbd>
      </button>
      <div class="topbar-actions">
        <button type="button" class="button icon search-mobile" aria-label="Cari" @click="palette?.open()">
          <Search :size="20" aria-hidden="true" />
        </button>
        <RouterLink to="/pengaturan" class="button icon" aria-label="Pengaturan">
          <Settings :size="20" aria-hidden="true" />
        </RouterLink>
        <button type="button" class="button primary add-desktop" @click="shell.openTask()">
          <Plus :size="18" aria-hidden="true" /> Tugas baru
        </button>
      </div>
    </header>

    <nav class="sidebar" aria-label="Utama">
      <RouterLink v-for="page in pages" :key="page.id" :to="page.to!">
        <component :is="page.icon" :size="18" aria-hidden="true" />
        <span class="grow">{{ page.label }}</span>
        <span v-if="page.id === 'tasks' && dueSoon" class="badge" :title="`${dueSoon} tugas jatuh tempo dalam 3 hari`">{{ dueSoon }}</span>
      </RouterLink>
    </nav>

    <main class="main">
      <p v-if="state.error" class="notice danger" role="alert">
        {{ state.error }}
        <button type="button" class="link" @click="state.error = ''">Tutup</button>
      </p>
      <h1 v-if="route.path !== '/'" class="page-title">{{ route.meta.title }}</h1>
      <RouterView />
      <p v-if="isDemo" class="demo-note">
        Mode contoh, data hanya ada di browser ini. <RouterLink to="/pengaturan">Selengkapnya</RouterLink>
      </p>
    </main>

    <nav class="tabbar" aria-label="Utama">
      <RouterLink v-for="tab in tabs.slice(0, 2)" :key="tab.id" :to="tab.to!">
        <component :is="tab.icon" :size="20" aria-hidden="true" /><span>{{ tab.label }}</span>
      </RouterLink>
      <button type="button" class="fab" aria-label="Tugas baru" @click="shell.openTask()">
        <Plus :size="24" aria-hidden="true" />
      </button>
      <RouterLink :to="tabs[2].to!">
        <component :is="tabs[2].icon" :size="20" aria-hidden="true" /><span>{{ tabs[2].label }}</span>
      </RouterLink>
      <button type="button" @click="menu?.open()">
        <LayoutGrid :size="20" aria-hidden="true" /><span>Menu</span>
      </button>
    </nav>

    <TaskDialog ref="taskDialog" />
    <BlockDialog ref="blockDialog" />
    <CommandPalette ref="palette" />
    <MenuSheet ref="menu" />
  </div>
</template>
