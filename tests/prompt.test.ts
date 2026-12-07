import { describe, expect, it } from 'vitest';
import { cleanMessages, systemPrompt } from '../supabase/functions/_shared/prompt.ts';

describe('cleanMessages', () => {
  it('membuang jawaban asisten di awal dan bentuk yang salah', () => {
    const input = [{ role: 'assistant', text: 'a' }, { role: 'system', text: 'b' }, { role: 'user', text: 'c' }];
    expect(cleanMessages(input)).toEqual([{ role: 'user', text: 'c' }]);
  });

  it('menolak bila pesan terakhir bukan dari pengguna', () => {
    expect(cleanMessages([{ role: 'user', text: 'a' }, { role: 'assistant', text: 'b' }])).toBeNull();
    expect(cleanMessages('halo')).toBeNull();
  });
});

describe('systemPrompt', () => {
  it('menulis deadline dalam zona waktu pengguna', () => {
    const text = systemPrompt(
      [{ title: 'Laporan', course: 'Jarkom', due_at: '2026-12-10T16:59:00Z', priority: 1 }],
      [],
      new Date('2026-12-08T00:00:00Z'),
      'Asia/Jakarta',
    );
    expect(text).toContain('23.59');
    expect(text).toContain('prioritas tinggi');
  });

  it('tidak gagal bila zona waktu ngawur', () => {
    expect(() => systemPrompt([], [], new Date(), 'Bukan/Zona')).not.toThrow();
  });
});
