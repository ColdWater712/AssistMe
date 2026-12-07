<script setup lang="ts">
import { nextTick, ref } from 'vue';
import { ArrowUp } from '@lucide/vue';
import { ask, isDemo, type ChatMessage } from '../lib/store';

const messages = ref<ChatMessage[]>([]);
const draft = ref('');
const busy = ref(false);
const error = ref('');
const end = ref<HTMLElement>();
const suggestions = [
  'Apa yang harus kukerjakan dulu hari ini?',
  'Susun jadwal belajarku untuk minggu ini',
  'Deadline mana yang paling mepet?',
];

async function send(text = draft.value) {
  const content = text.trim();
  if (!content || busy.value || isDemo) return;
  error.value = '';
  draft.value = '';
  messages.value.push({ role: 'user', text: content });
  busy.value = true;
  try {
    const { reply } = await ask(messages.value.slice(-8));
    messages.value.push({ role: 'assistant', text: reply });
  } catch (e) {
    messages.value.pop();
    draft.value = content;
    error.value = e instanceof Error ? e.message : String(e);
  } finally {
    busy.value = false;
    await nextTick();
    end.value?.scrollIntoView({ block: 'nearest' });
  }
}
</script>

<template>
  <div class="chat">
    <p v-if="isDemo" class="empty">
      Asisten AI aktif setelah Supabase dan API key terpasang. Langkahnya ada di README.
    </p>
    <template v-else>
      <p class="subtitle">
        Asisten membaca daftar tugas dan jadwalmu. Data itu dikirim ke penyedia AI, jadi jangan tulis hal sensitif di sini.
      </p>
      <ul v-if="!messages.length" class="suggestions">
        <li v-for="s in suggestions" :key="s">
          <button type="button" class="button" @click="send(s)">{{ s }}</button>
        </li>
      </ul>
    </template>

    <ol class="messages" aria-live="polite">
      <li v-for="(m, i) in messages" :key="i" :class="m.role">
        <span class="sr-only">{{ m.role === 'user' ? 'Kamu' : 'Asisten' }}: </span>{{ m.text }}
      </li>
      <li v-if="busy" class="assistant pending">Sedang menyusun jawaban</li>
    </ol>
    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <form ref="end" class="composer" @submit.prevent="send()">
      <input v-model="draft" aria-label="Pesan untuk asisten" placeholder="Tanya soal tugas atau jadwal" maxlength="1000" :disabled="isDemo" />
      <button type="submit" class="button primary icon" aria-label="Kirim" :disabled="isDemo || busy || !draft.trim()">
        <ArrowUp :size="20" aria-hidden="true" />
      </button>
    </form>
  </div>
</template>
