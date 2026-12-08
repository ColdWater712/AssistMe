<script setup lang="ts">
import { ref } from 'vue';
import {
  disableReminders, enableReminders, needsInstall, reminders, setLeads, testReminder, usesPush,
} from '../lib/reminders';
import { LEAD_OPTIONS } from '../../../backend/supabase/functions/_shared/reminders.ts';

const busy = ref(false);
const error = ref('');
const status = ref('');

async function run(work: () => Promise<unknown>, done = '') {
  busy.value = true;
  error.value = status.value = '';
  try {
    await work();
    status.value = done;
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e);
  } finally {
    busy.value = false;
  }
}

function toggle(hours: number, checked: boolean) {
  const leads = LEAD_OPTIONS.map((o) => o.hours).filter((h) => (h === hours ? checked : reminders.leads.includes(h)));
  run(() => setLeads(leads), 'Waktu pengingat disimpan.');
}
</script>

<template>
  <section id="pengingat" aria-labelledby="reminder-title">
    <h2 id="reminder-title">Pengingat deadline</h2>
    <p v-if="usesPush">Notifikasi dikirim ke perangkat ini walau aplikasi ditutup. Aktifkan di tiap perangkat.</p>
    <p v-else>Pengingat hanya muncul selama aplikasi terbuka. Notifikasi saat aplikasi ditutup perlu Supabase dan kunci push.</p>

    <fieldset class="choices" :disabled="busy">
      <legend>Ingatkan saya</legend>
      <label v-for="option in LEAD_OPTIONS" :key="option.hours">
        <input
          type="checkbox"
          :checked="reminders.leads.includes(option.hours)"
          @change="toggle(option.hours, ($event.target as HTMLInputElement).checked)"
        />
        {{ option.label }}
      </label>
    </fieldset>
    <p v-if="!reminders.leads.length" class="hint">Pilih minimal satu waktu agar pengingat muncul.</p>

    <p v-if="needsInstall" class="hint">
      Di iPhone atau iPad, buka menu Bagikan di Safari, pilih Add to Home Screen, lalu aktifkan dari aplikasi yang terpasang.
    </p>
    <p v-else-if="reminders.permission === 'unsupported'" class="hint">Browser ini tidak mendukung notifikasi.</p>
    <p v-else-if="reminders.permission === 'denied'" class="error">
      Notifikasi diblokir. Izinkan lewat ikon di samping alamat situs, lalu muat ulang halaman.
    </p>
    <div v-else class="row">
      <template v-if="reminders.enabled && reminders.permission === 'granted'">
        <button type="button" class="button" :disabled="busy" @click="run(testReminder, 'Notifikasi uji dikirim.')">Kirim notifikasi uji</button>
        <button type="button" class="button" :disabled="busy" @click="run(disableReminders, 'Notifikasi dimatikan.')">Matikan</button>
      </template>
      <button v-else type="button" class="button primary" :disabled="busy" @click="run(enableReminders, 'Notifikasi aktif di perangkat ini.')">
        {{ busy ? 'Memproses' : 'Aktifkan notifikasi' }}
      </button>
    </div>
    <p v-if="status" class="success" role="status">{{ status }}</p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
  </section>
</template>
