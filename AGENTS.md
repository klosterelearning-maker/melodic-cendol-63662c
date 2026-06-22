# AGENTS.md – SegarDesa Project

## Project Overview

SegarDesa adalah landing page UMKM desa untuk mempromosikan sayuran segar langsung dari petani lokal. Ini adalah project **hybrid** — static HTML/CSS/JS untuk frontend, dengan Netlify Functions (TypeScript) sebagai backend API dan Netlify Database (PostgreSQL) untuk persistensi data.

## Arsitektur

```
Browser → Static HTML/CSS/JS
       ↘ Netlify Functions (TypeScript) → Netlify Database (PostgreSQL)
```

- **Static layer**: `index.html`, `style.css`, `script.js`, `dashboard.html`, `dashboard.css`, `dashboard.js`
- **API layer**: `netlify/functions/*.ts` – TypeScript, di-bundle otomatis oleh Netlify esbuild
- **Data layer**: Drizzle ORM + Netlify Database; schema di `db/schema.ts`, migrations di `netlify/database/migrations/`

## Key Directories

| Path | Isi |
|---|---|
| `db/schema.ts` | Definisi tabel: `farmers` (pendaftar petani/pedagang) dan `orders` (pesanan) |
| `db/index.ts` | Inisialisasi Drizzle client via `drizzle-orm/netlify-db` |
| `netlify/functions/` | 3 API functions: `api-farmers`, `api-orders`, `api-dashboard` |
| `netlify/database/migrations/` | SQL migrations – auto-applied saat deploy |

## Coding Conventions

- **Tidak ada framework** – semua frontend adalah vanilla HTML/CSS/JS
- **TypeScript** hanya untuk Netlify Functions dan DB layer
- **Drizzle ORM @beta** – wajib `drizzle-orm@beta` dan `drizzle-kit@beta` untuk Netlify adapter
- Setiap function file mengeksport `default` handler dan `config` dengan `path`
- CORS headers disertakan di semua API responses
- Error responses menggunakan format `{ error: "pesan" }` dengan HTTP status yang sesuai

## Database Schema

### `farmers`
Menyimpan pendaftaran petani/pedagang dari form di `index.html#daftar-petani`.
- `sellerType`: `'petani' | 'pedagang' | 'kelompok'`
- `status`: `'pending' | 'approved' | 'rejected'` — dikelola via dashboard

### `orders`
Menyimpan pesanan yang diinput manual oleh admin via `dashboard.html`.
- `status`: `'pending' | 'completed' | 'cancelled'`
- `totalPrice` = `quantity × pricePerUnit` (dihitung di server)

## Non-Obvious Decisions

1. **Dashboard menggunakan Canvas charts tanpa library** — untuk menghindari dependency eksternal dan menjaga file size tetap kecil.

2. **Gambar produk menggunakan emoji + CSS gradient** — karena tidak ada aset gambar nyata; folder `images/` disediakan sebagai placeholder untuk gambar nyata kelak.

3. **Form pendaftaran petani POST ke `/api/farmers`** (bukan Netlify Forms) — agar data tersimpan di database dan dapat dikelola melalui dashboard admin.

4. **Farmer registration form menggunakan AJAX** — bukan form native POST — agar UX lebih baik (tidak reload halaman) dan bisa menampilkan pesan sukses inline.

5. **`api-dashboard` aggregate query** menggunakan `gte` + `sql` template dari Drizzle — karena `DATE()` function PostgreSQL perlu SQL literal untuk `GROUP BY`.

## Modifying the Project

- **Tambah tabel baru**: Edit `db/schema.ts`, lalu jalankan `npx drizzle-kit generate`
- **Tambah produk baru**: Edit array produk di `index.html` (section `#produk`) dan dropdown di `dashboard.html`
- **Ganti nomor WhatsApp**: Cari `6281234567890` di semua file dan ganti
- **Deploy**: Push ke GitHub dan connect ke Netlify, atau drag-and-drop folder via Netlify UI
