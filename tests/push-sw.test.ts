// Menjalankan public/push-sw.js dengan service worker tiruan.
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

function load() {
  const handlers: Record<string, (event: unknown) => void> = {};
  const self = {
    location: { origin: 'https://app.example' },
    addEventListener: (name: string, fn: (event: unknown) => void) => (handlers[name] = fn),
    registration: { showNotification: vi.fn(async () => {}) },
    clients: { matchAll: vi.fn(async () => []), openWindow: vi.fn(async () => {}) },
  };
  new Function('self', readFileSync(new URL('../public/push-sw.js', import.meta.url), 'utf8'))(self);
  const fire = async (name: string, event: object) => {
    let done: Promise<unknown> = Promise.resolve();
    handlers[name]({ ...event, waitUntil: (p: Promise<unknown>) => (done = p) });
    await done;
  };
  return { self, fire };
}

describe('push-sw', () => {
  it('menampilkan isi push', async () => {
    const { self, fire } = load();
    await fire('push', { data: { json: () => ({ title: 'Kuis', body: 'Besok', tag: '1', url: '/tugas' }) } });
    expect(self.registration.showNotification).toHaveBeenCalledWith('Kuis', expect.objectContaining({ body: 'Besok', tag: '1' }));
  });

  it('tetap menampilkan sesuatu bila isinya rusak', async () => {
    const { self, fire } = load();
    await fire('push', { data: { json: () => JSON.parse('x') } });
    expect(self.registration.showNotification).toHaveBeenCalledWith('Pengingat deadline', expect.anything());
  });

  it('ketukan hanya membuka alamat aplikasi sendiri', async () => {
    const { self, fire } = load();
    await fire('notificationclick', { notification: { close() {}, data: { url: 'https://evil.example/x' } } });
    expect(self.clients.openWindow).toHaveBeenCalledWith('https://app.example');
  });
});
