<script setup lang="ts">
import { ref } from 'vue';
import { supabase } from '../lib/supabase';

const email = ref('');
const password = ref('');
const busy = ref(false);
const error = ref('');

async function login() {
  busy.value = true;
  error.value = '';
  const result = await supabase!.auth.signInWithPassword({ email: email.value, password: password.value });
  if (result.error) error.value = `Gagal masuk: ${result.error.message}`;
  busy.value = false;
}
</script>

<template>
  <main class="login">
    <h1>Masuk ke AssistMe</h1>
    <p class="subtitle">Pakai akun yang kamu buat di Supabase, bukan password SSO kampus.</p>
    <form class="form" @submit.prevent="login">
      <label>Email <input v-model="email" type="email" required autocomplete="username" /></label>
      <label>Password <input v-model="password" type="password" required autocomplete="current-password" /></label>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button type="submit" class="button primary" :disabled="busy">{{ busy ? 'Memeriksa' : 'Masuk' }}</button>
    </form>
  </main>
</template>
