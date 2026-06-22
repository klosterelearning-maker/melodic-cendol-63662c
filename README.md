# SegarDesa

Website landing page statis untuk mempromosikan dan menjual produk sayuran segar dari UMKM Desa. Memperkenalkan brand **SegarDesa** — sayuran segar langsung dari petani lokal desa.

## Teknologi

- **Frontend**: HTML5, CSS3 (Flexbox & Grid), JavaScript (Vanilla)
- **Backend**: Netlify Functions (TypeScript / ESBuild)
- **Database**: Netlify Database (PostgreSQL via `@netlify/database` + Drizzle ORM)
- **Deployment**: Netlify

## Struktur File

```
├── index.html          # Landing page utama
├── style.css           # Stylesheet landing page
├── script.js           # JavaScript landing page
├── dashboard.html      # Dashboard admin penjualan
├── dashboard.css       # Stylesheet dashboard
├── dashboard.js        # JavaScript dashboard
├── images/             # Folder gambar produk (placeholder)
├── db/
│   ├── schema.ts       # Definisi tabel database (Drizzle ORM)
│   └── index.ts        # Inisialisasi koneksi database
├── netlify/
│   ├── functions/
│   │   ├── api-farmers.ts    # API CRUD petani/pedagang
│   │   ├── api-orders.ts     # API CRUD pesanan
│   │   └── api-dashboard.ts  # API statistik dashboard
│   └── database/
│       └── migrations/       # Migrasi database (auto-generated)
├── drizzle.config.ts   # Konfigurasi Drizzle Kit
├── netlify.toml        # Konfigurasi Netlify
└── package.json
```

## Cara Menjalankan Secara Lokal

1. **Install dependensi**:
   ```bash
   npm install
   ```

2. **Jalankan development server** (dengan Netlify CLI):
   ```bash
   netlify dev
   ```
   Website akan terbuka di `http://localhost:8888`

3. **Atau buka langsung** `index.html` di browser (fitur API/database tidak akan berfungsi tanpa Netlify CLI).

## Cara Deploy ke Netlify (Drag & Drop)

1. Pastikan sudah punya akun di [netlify.com](https://netlify.com)
2. Buka [app.netlify.com](https://app.netlify.com)
3. Di halaman "Sites", seret-dan-lepas folder project ke area drop zone
4. Netlify akan otomatis mendeteksi konfigurasi dari `netlify.toml`
5. Deploy selesai — website Anda live!

> **Catatan**: Untuk fitur database (form pendaftaran petani & dashboard), deploy harus dilakukan via Netlify CLI atau GitHub integration agar database otomatis ter-provisioning.

## Halaman Website

| Halaman | URL | Deskripsi |
|---|---|---|
| Landing Page | `/` | Halaman utama dengan semua section |
| Dashboard Admin | `/dashboard.html` | Pantau penjualan & kelola data |

## API Endpoints

| Method | Path | Deskripsi |
|---|---|---|
| GET | `/api/farmers` | Daftar petani terdaftar |
| POST | `/api/farmers` | Tambah pendaftaran petani baru |
| PATCH | `/api/farmers?id=X` | Update status petani |
| GET | `/api/orders` | Daftar pesanan |
| POST | `/api/orders` | Tambah pesanan baru |
| PATCH | `/api/orders?id=X` | Update status pesanan |
| GET | `/api/dashboard` | Statistik ringkasan dashboard |
