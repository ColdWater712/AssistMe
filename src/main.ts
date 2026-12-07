import { createApp } from 'vue';
import { createRouter, createWebHistory } from 'vue-router';
import { registerSW } from 'virtual:pwa-register';
import '@fontsource-variable/atkinson-hyperlegible-next';
import './styles.css';
import App from './App.vue';
import TodayView from './views/TodayView.vue';
import TasksView from './views/TasksView.vue';
import ScheduleView from './views/ScheduleView.vue';
import AssistantView from './views/AssistantView.vue';
import SettingsView from './views/SettingsView.vue';
import { init } from './lib/store';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: TodayView, meta: { title: 'Hari ini' } },
    { path: '/tugas', component: TasksView, meta: { title: 'Tugas' } },
    { path: '/jadwal', component: ScheduleView, meta: { title: 'Jadwal' } },
    { path: '/asisten', component: AssistantView, meta: { title: 'Asisten' } },
    { path: '/pengaturan', component: SettingsView, meta: { title: 'Pengaturan' } },
    { path: '/:rest(.*)*', redirect: '/' },
  ],
});

registerSW({ immediate: true });
createApp(App).use(router).mount('#app');
init();
