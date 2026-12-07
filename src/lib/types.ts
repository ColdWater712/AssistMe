export type Priority = 1 | 2 | 3; // 1 = tinggi

export interface Task {
  id: string;
  title: string;
  course: string;
  due_at: string | null;
  priority: Priority;
  notes: string;
  done: boolean;
  source: 'manual' | 'lms';
  source_uid: string | null;
}

export type BlockKind = 'kuliah' | 'belajar' | 'lain';

export interface Block {
  id: string;
  title: string;
  day: number; // 1 = Senin ... 7 = Minggu
  starts: string; // "08:30"
  ends: string;
  location: string;
  kind: BlockKind;
}

export interface Feed {
  url: string;
  last_synced_at: string | null;
  last_error: string | null;
}
