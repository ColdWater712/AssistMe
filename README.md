# AssistMe

Asisten pribadi untuk mengatur tugas dan waktu, dengan deadline dari LMS Telkom University. Berjalan di HP dan laptop, bisa dipasang sebagai aplikasi (PWA).

## Fitur

- **Beranda:** hitung mundur deadline terdekat, menu cepat, beban 7 hari, dan jadwal hari ini
- **Cari (Ctrl+K):** buka tugas atau jalankan perintah dari mana saja
- **Tugas:** tugas pribadi dan tugas LMS, prioritas, catatan, pencarian
- **Jadwal:** jadwal mingguan kuliah dan waktu belajar
- **Kalender LMS:** sinkron otomatis dari URL ekspor kalender, atau impor file `.ics`
- **Asisten AI:** tanya jawab soal tugas dan jadwal (Gemini, cadangan Groq). Asisten hanya membaca, tidak mengubah data
- **Pengingat deadline:** 3 hari, 1 hari, atau 3 jam sebelum deadline. Dengan Supabase dan kunci push, notifikasi sampai walau aplikasi ditutup; tanpa itu hanya selama aplikasi terbuka

## Susunan folder

| Folder | Isi |
|---|---|
| `frontend/` | aplikasi Vue (PWA) yang tampil di HP dan laptop |
| `backend/` | database, fungsi server Supabase, dan Cloudflare Worker |

## Coba di komputer

Perlu Node.js 22 atau lebih baru.

```sh
cd frontend
npm install
npm run dev
```

Tanpa konfigurasi, aplikasi berjalan dalam **mode contoh**: data hanya ada di browser, kalender LMS diimpor dari file, asisten AI nonaktif, dan pengingat hanya muncul selama aplikasi terbuka.

## Aktifkan penuh

Semua layanan di bawah punya paket gratis. Batas paket gratis bisa berubah.

### 1. Supabase (database, login, server)

1. Buat proyek di [supabase.com](https://supabase.com). Pilih region Singapore.
2. Di folder `backend`, ganti `PROJECT_REF` dengan ID proyekmu:

   ```sh
   cd backend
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

### 3. Kunci notifikasi push

Buat sepasang kunci VAPID sekali saja:

```sh
npx web-push generate-vapid-keys
```

Tambahkan ke **Edge Functions > Secrets** di Supabase:

| Nama | Isi |
|---|---|
| `VAPID_PUBLIC_KEY` | kunci publik |
| `VAPID_PRIVATE_KEY` | kunci privat. Jangan di-commit dan jangan ditaruh di Cloudflare Pages |
| `VAPID_SUBJECT` | `mailto:` diikuti emailmu. Dikirim ke layanan push sebagai kontak |

Kunci publiknya juga dipakai di langkah berikut.

### 4. Cloudflare Pages (tampilan)

Hubungkan repo ini di dashboard Cloudflare, lalu isi:

- Root directory: `frontend`
- Build command: `npm run build`
- Output directory: `dist`
- Environment variables: `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` (anon atau publishable key dari **Project Settings > API**)
- Untuk notifikasi: `VITE_VAPID_PUBLIC_KEY`, isinya kunci publik VAPID

Jangan pernah memasukkan `service_role` atau secret key ke sini.

### 5. Cloudflare Worker (sinkron dan pengingat tiap 15 menit)

Isi `PROJECT_REF` di `backend/worker/wrangler.toml`, lalu:

```sh
cd backend/worker
npx wrangler deploy
npx wrangler secret put CRON_SECRET
```

Isi nilai yang sama dengan `CRON_SECRET` di Supabase.

### 6. Hubungkan LMS dan aktifkan notifikasi

Buka aplikasimu, masuk, lalu ke **Pengaturan**. Ikuti langkah di sana dan tempel URL kalender. URL itu berisi token pribadi, jadi jangan dibagikan atau di-commit.

Lalu di bagian **Pengingat deadline**, tekan **Aktifkan notifikasi** dan **Kirim notifikasi uji**. Lakukan di tiap perangkat. Di iPhone atau iPad, pasang dulu aplikasinya lewat **Add to Home Screen**.

## Pengembangan

Tiap folder punya dependensi sendiri. Dari folder utama:

```sh
cd frontend
npm install
npm test
npm run build
```

```sh
cd backend
npm install
npm test
```

Untuk menjalankan mode penuh di lokal, salin `frontend/.env.example` menjadi `frontend/.env` dan isi.

Menambah fitur: daftarkan di `frontend/src/lib/features.ts` (muncul otomatis di menu HP dan pencarian, juga di sidebar bila `group` bernilai `Halaman`; `quick: true` untuk menu cepat), lalu tambahkan rutenya di `frontend/src/main.ts`.

| Folder | Isi |
|---|---|
| `frontend/src/` | halaman, komponen, dan penyimpanan data |
| `backend/supabase/migrations/` | tabel dan aturan akses |
| `backend/supabase/functions/` | sinkron LMS, pengingat, dan asisten AI |
| `backend/supabase/functions/_shared/` | logika bersama; `frontend` juga mengimpor pembaca kalender dan aturan pengingat dari sini |
| `backend/worker/` | pemicu berkala |
| `backend/tests/`, `frontend/tests/` | tes |
