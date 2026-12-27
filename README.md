Waguri

Waguri adalah addon agregator stream untuk Nuvio / Stremio. Menggabungkan beberapa sumber stream melalui satu manifest.

Install

Salin URL berikut dan tambahkan melalui menu Addon di Nuvio atau Stremio:

https://waguri.n4pxyz.workers.dev/manifest.json

Pengguna cukup memasang satu addon, yaitu Waguri.

Sumber

- PenguPlay
- CNCVerse Bridge
- PencariMovie

Fitur

- Satu manifest untuk beberapa sumber.
- Mendukung Movie, Series, dan Anime.
- Menggabungkan hasil stream.
- Menghapus stream duplikat.
- Label sumber keluaran menggunakan nama Waguri.

Endpoint

Endpoint| Fungsi
"/manifest.json"| Manifest addon
"/stream/{type}/{id}.json"| Mengambil stream
"/health"| Memeriksa status Worker

Konfigurasi Cloudflare Secrets

Tambahkan ketiga Secret berikut di Cloudflare Dashboard → Workers & Pages → "waguri" → Settings → Variables and Secrets.

Secret| Value
"PENGU_MANIFEST_URL"| URL manifest PenguPlay
"CNCVERSE_MANIFEST_URL"| URL manifest CNCVerse
"PENCARIMOVIE_MANIFEST_URL"| URL manifest PencariMovie

Isi setiap value dengan URL manifest lengkap.

Keamanan: Jangan menyimpan URL bertoken atau API key di repository publik. Gunakan Cloudflare Secrets.

Struktur Project

Waguri/
├── src/
│   └── index.js
├── wrangler.toml
└── README.md

Deployment

1. Hubungkan repository "N4pxyz/Waguri" ke Cloudflare Workers.
2. Pilih branch "main".
3. Kosongkan Build command.
4. Deploy command: "npx wrangler deploy".
5. Tambahkan ketiga Cloudflare Secrets.
6. Jalankan deployment.

Pastikan "compatibility_date" di "wrangler.toml" bukan tanggal masa depan.

Catatan

Ketersediaan stream bergantung pada layanan sumber yang dikonfigurasi. Gunakan addon sesuai ketentuan layanan dan hukum yang berlaku.

Version

"1.7.0"