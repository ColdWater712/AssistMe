import { addDays, isoDay } from './dates';
import type { Block, Task } from './types';

const at = (days: number, hour: number, minute = 0) => {
  const d = addDays(new Date(), days);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
};

const task = (title: string, course: string, due: string | null, extra: Partial<Task> = {}): Task => ({
  id: crypto.randomUUID(),
  title,
  course,
  due_at: due,
  priority: 2,
  notes: '',
  done: false,
  source: 'manual',
  source_uid: null,
  ...extra,
});

export const sampleTasks = (): Task[] => [
  task('Laporan praktikum modul 4', 'Jaringan Komputer', at(0, 23, 59), { priority: 1 }),
  task('Kuis 3: normalisasi', 'Basis Data', at(1, 21)),
  task('Tugas besar tahap 2', 'Rekayasa Perangkat Lunak', at(4, 23, 59), { priority: 1 }),
  task('Baca bab 7 sebelum kelas', 'Kecerdasan Buatan', at(6, 8, 30), { priority: 3 }),
  task('Perpanjang peminjaman buku', '', null, { priority: 3 }),
];

export const sampleBlocks = (): Block[] => {
  const today = isoDay(new Date());
  const block = (title: string, day: number, starts: string, ends: string, location: string, kind: Block['kind']): Block => ({
    id: crypto.randomUUID(), title, day, starts, ends, location, kind,
  });
  return [
    block('Basis Data', today, '08:30', '10:30', 'Ruang contoh 1', 'kuliah'),
    block('Kerjakan laporan praktikum', today, '19:00', '21:00', '', 'belajar'),
    block('Jaringan Komputer', (today % 7) + 1, '10:30', '12:30', 'Ruang contoh 2', 'kuliah'),
  ];
};
