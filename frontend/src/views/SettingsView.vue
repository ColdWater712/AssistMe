<script setup lang="ts">
import { ref } from 'vue';
import ReminderSettings from '../components/ReminderSettings.vue';
import { disableReminders } from '../lib/reminders';
import { importItems, isDemo, now, removeFeed, resetDemo, saveFeed, state, syncNow } from '../lib/store';
import { supabase } from '../lib/supabase';
import { parseIcs } from '../../../backend/supabase/functions/_shared/ics.ts';
import { dueLabel } from '../lib/dates';

const url = ref('');
const busy = ref(false);
const error = ref('');
const status = ref('');
const confirmingReset = ref(false);

async function run(work: () => Promise<string>) {
  busy.value = true;
  error.value = status.value = '';
  try {
    status.value = await work();
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e);
  } finally {
    busy.value = false;
  }
}

const connect = () =>
  run(async () => {
    await saveFeed(url.value);
    url.value = '';
    return 'Kalender terhubung.';
  });

const sync = () => run(async () => (await syncNow(), 'Sinkronisasi selesai.'));
const disconnect = () => run(async () => (await removeFeed(), 'Kalender diputus. Tugas yang sudah masuk tetap ada.'));

// Perangkat yang sudah keluar tidak boleh terus menerima nama tugas.
async function signOut() {
  await disableReminders().catch(() => {});
  await supabase?.auth.signOut();
}

function onFile(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  run(async () => {
    if (file.size > 2_000_000) throw new Error('File terlalu besar untuk kalender (maksimal 2 MB).');
    const { added, updated } = await importItems(parseIcs(await file.text()));
    return `${added} tugas baru, ${updated} diperbarui.`;
  });
}

function reset() {
  if (!confirmingReset.value) {
    confirmingReset.value = true;
    return;
  }
  resetDemo();
  confirmingReset.value = false;
  status.value = 'Data di browser ini sudah dikosongkan.';
}
</script>

<template>
  <div class="settings">
    <section id="lms" aria-labelledby="lms-title">
      <h2 id="lms-title">Kalender LMS</h2>
      <ol class="steps">
        <li>Buka <a href="https://lms.telkomuniversity.ac.id/calendar/export.php" target="_blank" rel="noreferrer">halaman ekspor kalender LMS</a> dan login</li>
        <li>Pilih semua event dan rentang waktu paling lebar</li>
        <li v-if="isDemo">Klik <strong>Export</strong>, lalu pilih file .ics yang terunduh di bawah ini</li>
        <li v-else>Klik <strong>Get calendar URL</strong>, lalu tempel di bawah ini</li>
      </ol>

      <template v-if="!isDemo">
        <div v-if="state.feed">
          <p>
            Terhubung.
            <span v-if="state.feed.last_synced_at">Terakhir sinkron: {{ dueLabel(state.feed.last_synced_at, now) }}.</span>
          </p>
          <p v-if="state.feed.last_error" class="error">{{ state.feed.last_error }}</p>
          <div class="row">
            <button type="button" class="button primary" :disabled="busy" @click="sync">{{ busy ? 'Memproses' : 'Sinkronkan sekarang' }}</button>
            <button type="button" class="button" :disabled="busy" @click="disconnect">Putuskan</button>
          </div>
        </div>
        <form v-else class="form" @submit.prevent="connect">
          <label>URL kalender
            <input v-model="url" type="url" required autocomplete="off" placeholder="https://lms.telkomuniversity.ac.id/…" />
          </label>
          <p class="hint">URL ini berisi token pribadimu. Jangan dibagikan.</p>
          <button type="submit" class="button primary" :disabled="busy">{{ busy ? 'Menghubungkan' : 'Hubungkan' }}</button>
        </form>
      </template>

      <label class="file">
        {{ isDemo ? 'Impor file kalender (.ics)' : 'Atau impor file .ics sekali' }}
        <input type="file" accept=".ics,text/calendar" :disabled="busy" @change="onFile" />
      </label>
      <p v-if="status" class="success" role="status">{{ status }}</p>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
    </section>

    <ReminderSettings />

    <section v-if="isDemo" aria-labelledby="demo-title">
      <h2 id="demo-title">Mode contoh</h2>
      <p>Tugas dan jadwal tersimpan di browser ini saja. Sinkron antar perangkat, kalender otomatis, dan asisten AI aktif setelah Supabase dipasang.</p>
      <button type="button" class="button danger" @click="reset">
        {{ confirmingReset ? 'Ya, kosongkan semua' : 'Kosongkan data' }}
      </button>
    </section>
    <section v-else aria-labelledby="account-title">
      <h2 id="account-title">Akun</h2>
      <p>{{ state.session?.user.email }}</p>
      <button type="button" class="button" @click="signOut">Keluar</button>
    </section>
  </div>
</template>
