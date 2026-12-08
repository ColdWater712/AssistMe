import { createApp } from 'vue';
import { createRouter, createWebHistory } from 'vue-router';
import { registerSW } from 'virtual:pwa-register';
import '@fontsource-variable/schibsted-grotesk';
import './styles.css';
import App from './App.vue';
import TodayView from './views/TodayView.vue';
import TasksView from './views/TasksView.vue';
import ScheduleView from './views/ScheduleView.vue';
import AssistantView from './views/AssistantView.vue';
import SettingsView from './views/SettingsView.vue';
import { init } from './lib/store';
import { startReminders } from './lib/reminders';

const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: (to) => (to.hash ? { el: to.hash } : { top: 0 }),
  routes: [
    { path: '/', component: TodayView, meta: { title: 'Beranda' } },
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
startReminders();
