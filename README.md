# Waguri

Addon HTTP untuk Nuvio / Stremio.

## Sumber yang digabungkan

- PenguPlay
- CNCVerse Bridge
- PencariMovie

## Struktur project

```text
Waguri/
├── src/
│   └── index.js
├── wrangler.toml
└── README.md
```

## Konfigurasi rahasia Cloudflare

Tambahkan Secret pada Worker bernama `waguri`:

| Name | Value |
|---|---|
| `PENGU_MANIFEST_URL` | URL manifest PenguPlay dengan token aktif |

Jangan menyimpan URL bertoken atau API key di repository Public. Jika token sebelumnya sudah terunggah atau dibagikan, cabut/perbarui token tersebut terlebih dahulu.

## GitHub Auto Deploy

1. Buka Cloudflare Dashboard → Workers & Pages.
2. Pilih Worker `waguri`.
3. Buka Settings → Builds → Connect.
4. Pilih repository `N4pxyz/Waguri`.
5. Production branch: `main`.
6. Build command: kosongkan.
7. Deploy command: `npx wrangler deploy`.
8. Simpan koneksi.

Pastikan nama Worker di Cloudflare sama dengan `name` di `wrangler.toml`.

## Endpoint

- Manifest: `/` atau `/manifest.json`
- Stream: `/stream/{type}/{id}.json`

## Versi

`1.6.1`
