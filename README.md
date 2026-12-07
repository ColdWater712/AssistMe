# AssistMe

Asisten pribadi untuk mengatur tugas dan waktu, dengan deadline dari LMS Telkom University. Berjalan di HP dan laptop, bisa dipasang sebagai aplikasi (PWA).

## Fitur

- **Beranda:** hitung mundur deadline terdekat, menu cepat, beban 7 hari, dan jadwal hari ini
- **Cari (Ctrl+K):** buka tugas atau jalankan perintah dari mana saja
- **Tugas:** tugas pribadi dan tugas LMS, prioritas, catatan, pencarian
- **Jadwal:** jadwal mingguan kuliah dan waktu belajar
- **Kalender LMS:** sinkron otomatis dari URL ekspor kalender, atau impor file `.ics`
- **Asisten AI:** tanya jawab soal tugas dan jadwal (Gemini, cadangan Groq). Asisten hanya membaca, tidak mengubah data

Belum ada: notifikasi pengingat ke HP.

## Coba di komputer

Perlu Node.js 22 atau lebih baru.

```sh
npm install
npm run dev
```

Tanpa konfigurasi, aplikasi berjalan dalam **mode contoh**: data hanya ada di browser, kalender LMS diimpor dari file, dan asisten AI nonaktif.

## Aktifkan penuh

Semua layanan di bawah punya paket gratis. Batas paket gratis bisa berubah.

### 1. Supabase (database, login, server)

1. Buat proyek di [supabase.com](https://supabase.com). Pilih region Singapore.
2. Di folder proyek ini, ganti `PROJECT_REF` dengan ID proyekmu:

   ```sh
   npx supabase login
   npx supabase link --project-ref PROJECT_REF
   npx supabase db push
   npx supabase functions deploy
   ```

3. Buat satu akun untuk dirimu: **Authentication > Users > Add user**, centang konfirmasi otomatis. Pakai password baru, jangan password SSO kampus.
4. **Wajib:** matikan pendaftaran di **Authentication > Sign In / Providers > Allow new users to sign up**. Tanpa ini orang lain bisa mendaftar dan memakai kuota AI-mu.

### 2. API key AI

- Gemini: buat di [aistudio.google.com](https://aistudio.google.com/apikey)
- Groq (opsional, cadangan): buat di [console.groq.com](https://console.groq.com/keys)

Buat juga `CRON_SECRET`, yaitu teks acak yang panjang. Perintah PowerShell untuk membuatnya:

```powershell
[guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
```

Simpan semuanya di Supabase, lewat **Edge Functions > Secrets** di dashboard:

| Nama | Wajib | Isi |
|---|---|---|
| `GEMINI_API_KEY` | ya | API key Gemini |
| `CRON_SECRET` | ya | teks acak di atas |
| `GROQ_API_KEY` | tidak | API key Groq |
| `GEMINI_MODEL` | tidak | bawaan `gemini-3.1-flash-lite`; ganti bila model itu sudah tidak ada |
| `AI_DAILY_LIMIT` | tidak | batas pesan per hari, bawaan 50 |
| `APP_ORIGIN` | tidak | alamat aplikasimu, misalnya `https://assistme.pages.dev` |

Di free tier, isi percakapan bisa dipakai penyedia AI untuk meningkatkan layanan mereka.

### 3. Cloudflare Pages (tampilan)

Hubungkan repo ini di dashboard Cloudflare, lalu isi:

- Build command: `npm run build`
- Output directory: `dist`
- Environment variables: `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` (anon atau publishable key dari **Project Settings > API**)

Jangan pernah memasukkan `service_role` atau secret key ke sini.

### 4. Cloudflare Worker (sinkron tiap 30 menit)

Isi `PROJECT_REF` di `worker/wrangler.toml`, lalu:

```sh
cd worker
npx wrangler deploy
npx wrangler secret put CRON_SECRET
```

Isi nilai yang sama dengan `CRON_SECRET` di Supabase.

### 5. Hubungkan LMS

Buka aplikasimu, masuk, lalu ke **Pengaturan**. Ikuti langkah di sana dan tempel URL kalender. URL itu berisi token pribadi, jadi jangan dibagikan atau di-commit.

## Pengembangan

```sh
npm test
npm run build
```

Untuk menjalankan mode penuh di lokal, salin `.env.example` menjadi `.env` dan isi.

Menambah fitur: daftarkan di `src/lib/features.ts` (muncul otomatis di menu HP dan pencarian, juga di sidebar bila `group` bernilai `Halaman`; `quick: true` untuk menu cepat), lalu tambahkan rutenya di `src/main.ts`.

| Folder | Isi |
|---|---|
| `src/` | aplikasi Vue |
| `supabase/migrations/` | tabel dan aturan akses |
| `supabase/functions/` | sinkron LMS dan asisten AI |
| `worker/` | pemicu berkala |
| `tests/` | parser kalender, prompt, dan aturan akses database |
