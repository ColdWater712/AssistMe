// Satu-satunya daftar fitur. Menu cepat, sidebar, menu HP, dan pencarian dibangun dari sini,
// jadi fitur baru cukup ditambah satu entri (plus rutenya di main.ts).
import type { Component } from 'vue';
import {
  Bell, CalendarDays, CalendarPlus, FileDown, GraduationCap, House, ListChecks, Search, Settings, Sparkles, SquarePen,
} from '@lucide/vue';

export type ActionName = 'newTask' | 'newBlock' | 'search';
export type Group = 'Halaman' | 'Aksi cepat';

export interface Feature {
  id: string;
  label: string;
  icon: Component;
  group: Group;
  to?: string;
  action?: ActionName;
  /** Tampil di menu cepat beranda. */
  quick?: boolean;
  keywords?: string;
}

export const features: Feature[] = [
  { id: 'home', label: 'Beranda', icon: House, group: 'Halaman', to: '/', keywords: 'hari ini' },
  { id: 'tasks', label: 'Tugas', icon: ListChecks, group: 'Halaman', to: '/tugas', keywords: 'deadline' },
  { id: 'schedule', label: 'Jadwal', icon: CalendarDays, group: 'Halaman', to: '/jadwal', keywords: 'kuliah belajar' },
  { id: 'assistant', label: 'Asisten', icon: Sparkles, group: 'Halaman', to: '/asisten', keywords: 'ai chat tanya' },
  { id: 'settings', label: 'Pengaturan', icon: Settings, group: 'Halaman', to: '/pengaturan', keywords: 'akun' },

  { id: 'new-task', label: 'Tugas baru', icon: SquarePen, group: 'Aksi cepat', action: 'newTask', quick: true, keywords: 'tambah' },
  { id: 'new-block', label: 'Jadwal baru', icon: CalendarPlus, group: 'Aksi cepat', action: 'newBlock', quick: true, keywords: 'tambah kelas' },
  { id: 'lms', label: 'Tugas LMS', icon: GraduationCap, group: 'Aksi cepat', to: '/tugas?saring=lms', quick: true, keywords: 'kampus celoe' },
  { id: 'import', label: 'Impor LMS', icon: FileDown, group: 'Aksi cepat', to: '/pengaturan#lms', quick: true, keywords: 'kalender ics sinkron' },
  { id: 'ask', label: 'Tanya AI', icon: Sparkles, group: 'Aksi cepat', to: '/asisten', quick: true, keywords: 'asisten' },
  { id: 'reminders', label: 'Pengingat', icon: Bell, group: 'Aksi cepat', to: '/pengaturan#pengingat', keywords: 'notifikasi deadline alarm' },
  { id: 'search', label: 'Cari', icon: Search, group: 'Aksi cepat', action: 'search', quick: true },
];

export const groups: Group[] = ['Halaman', 'Aksi cepat'];
export const feature = (id: string) => features.find((f) => f.id === id)!;
