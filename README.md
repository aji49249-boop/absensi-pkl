# Absensi PKL — Vercel + Google Sheets API

Aplikasi ini langsung membaca & menulis ke Google Sheets "Absensi PKL" memakai
*service account* Google Cloud, tanpa Apps Script. Dibangun dengan Next.js
supaya bisa di-deploy ke Vercel.

## 1. Buat Service Account di Google Cloud (gratis, tanpa kartu kredit)

1. Buka https://console.cloud.google.com/ , buat project baru (atau pakai yang sudah ada).
2. Di menu pencarian atas, cari **"Google Sheets API"** > klik **Enable**.
3. Buka menu **IAM & Admin > Service Accounts** > **Create Service Account**.
   - Nama bebas, misalnya `absensi-pkl-bot`.
   - Role: boleh dikosongkan / skip (tidak perlu role project).
4. Setelah service account dibuat, klik masuk ke dalamnya > tab **Keys** >
   **Add Key > Create new key > JSON** > unduh file JSON-nya.
5. Buka file JSON itu, catat dua nilai:
   - `client_email` → contoh: `absensi-pkl-bot@nama-project.iam.gserviceaccount.com`
   - `private_key` → teks panjang diawali `-----BEGIN PRIVATE KEY-----`

## 2. Bagikan spreadsheet ke service account

1. Buka spreadsheet "Absensi_PKL_Agustus_2026_Professional" di Google Sheets.
2. Klik **Share/Bagikan**, tempel `client_email` dari langkah 1, beri akses **Editor**.
   (Tanpa ini, service account tidak bisa baca/tulis sheetnya sama sekali.)
3. Catat juga **Spreadsheet ID** dari URL-nya:
   `https://docs.google.com/spreadsheets/d/INI_ID_NYA/edit`

## 3. Coba jalankan di komputer sendiri (opsional tapi disarankan)

```bash
npm install
cp .env.local.example .env.local
# edit .env.local, isi GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY, SPREADSHEET_ID
npm run dev
```

Buka http://localhost:3000 , coba ketik nama siswa yang ada di tab bulan berjalan, tekan "Absen Sekarang".

## 4. Deploy ke Vercel

Paling gampang pakai Vercel CLI (tidak wajib punya akun GitHub):

```bash
npm install -g vercel
vercel login
vercel
```

Ikuti pertanyaan di terminal (pilih default untuk semua). Setelah selesai,
Vercel akan kasih link preview. Supaya datanya benar, environment variable
WAJIB diisi dulu di dashboard Vercel:

1. Buka https://vercel.com/dashboard , pilih project ini.
2. **Settings > Environment Variables**, tambahkan 3 variabel:
   - `GOOGLE_SERVICE_ACCOUNT_EMAIL`
   - `GOOGLE_PRIVATE_KEY` (tempel apa adanya, termasuk baris
     `-----BEGIN PRIVATE KEY-----` dan `-----END PRIVATE KEY-----`)
   - `SPREADSHEET_ID`
3. Setelah disimpan, klik **Deployments > (deployment terakhir) > Redeploy**
   supaya environment variable-nya kepakai.

Kalau mau tanpa CLI: push folder ini ke repo GitHub, lalu di vercel.com klik
**Add New Project > Import dari GitHub**, isi environment variables yang sama
sebelum klik Deploy.

## 5. Setelah live

- Link yang diberi Vercel (misalnya `https://absensi-pkl.vercel.app`) adalah
  halaman "ketik nama, tekan Absen" — ini yang di-scan dari QR code di pos satpam.
- Minta Claude generate ulang QR code-nya supaya mengarah ke link Vercel ini
  (bukan link script.google.com yang lama).

## Catatan format sheet

Kode ini mengasumsikan format yang sama seperti tab "Absensi PKL Agustus 2026":
baris header berisi `No | Nama | Nama Sekolah | No. HP | 1 2 3 ... 31 | Keterangan`,
dan tiap bulan punya tab baru bernama `Absensi PKL <Bulan> <Tahun>`. Kalau
format kolomnya berubah, sesuaikan konstanta `COL_*` di `lib/sheets.js`.
