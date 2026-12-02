# Mini Project Timesheet

Aplikasi untuk mencatat aktivitas kerja (durasi dalam menit) dan melihat rekap total durasi per periode.

- **User** mengelola timesheet miliknya sendiri dan melihat rekap pribadi.
- **Admin** mengelola akun (buat, ubah, nonaktifkan), membaca timesheet lintas user, dan melihat rekap lintas user. Admin tidak dapat mengubah atau menghapus timesheet milik user lain.

Sumber kebutuhan: [`docs/PRD.md`](docs/PRD.md). Rencana kerja: [`docs/PLAN.md`](docs/PLAN.md).

## Daftar isi

1. [Versi dependency](#1-versi-dependency)
2. [Setup di mesin Windows baru](#2-setup-di-mesin-windows-baru)
3. [Akun seed](#3-akun-seed)
4. [Mekanisme sesi](#4-mekanisme-sesi)
5. [Environment variable](#5-environment-variable)
6. [Struktur folder](#6-struktur-folder)
7. [Dokumentasi API](#7-dokumentasi-api)
8. [Dokumen lain](#8-dokumen-lain)
9. [Etc.] (#9-seeder-dan-start)

## 1. Versi dependency

### Toolchain yang dibutuhkan

Mengikuti `AGENTS.md`: Windows 11 native (tanpa Docker/WSL) dan PowerShell.

| Alat | Kebutuhan | Versi terpasang di mesin pengembang |
|------|-----------|--------------------------------------|
| JDK | 17 (`java.version` di `pom.xml`) | _isi dari `java -version`_ |
| Maven | 3.9 | _isi dari `mvn -v`_ |
| Node.js + npm | Node 24 | _isi dari `node -v` dan `npm -v`_ |
| PostgreSQL (native) | belum ditentukan di repo | _isi dari `psql --version`_ |
| Git | – | _isi dari `git --version`_ |

Kolom terakhir sengaja dikosongkan karena versi ini bergantung pada mesin yang dipakai. Jalankan perintah berikut lalu salin hasilnya ke tabel:

```powershell
java -version
mvn -v
node -v
npm -v
psql --version
git --version
```

### Backend (dari `backend/pom.xml`)

| Komponen | Versi |
|----------|-------|
| Java | 17 |
| Spring Boot (`spring-boot-starter-parent`) | 3.2.5 |
| springdoc-openapi (`springdoc-openapi-starter-webmvc-ui`) | 2.2.0 |
| Starter: web, data-jpa, jdbc, validation, security | dikelola Spring Boot 3.2.5 |
| Flyway (`flyway-core`) | dikelola Spring Boot 3.2.5 |
| PostgreSQL JDBC driver (scope runtime) | dikelola Spring Boot 3.2.5 |
| Test: `spring-boot-starter-test`, `spring-security-test` | dikelola Spring Boot 3.2.5 |

Versi transitif yang pasti dapat dilihat dengan `mvn dependency:tree` di folder `backend`.

### Frontend (versi terpasang dari `frontend/package-lock.json`)

| Paket | Versi terpasang | Rentang di `package.json` |
|-------|-----------------|---------------------------|
| react | 19.3.1 | ^19.3.1 |
| react-dom | 19.3.1 | ^19.3.1 |
| react-router-dom | 7.18.7 | ^7.18.7 |
| tailwindcss | 4.3.5 | ^4.3.5 |
| @tailwindcss/vite | 4.3.5 | ^4.3.5 |
| vite | 8.4.0 | ^8.4.0 |
| typescript | 7.0.2 | ~7.0.2 |
| @vitejs/plugin-react | 6.3.0 | ^6.3.0 |
| oxlint | 1.95.0 | ^1.94.0 |
| @types/node | 26.6.11 | ^26.6.6 |
| @types/react | 19.3.3 | ^19.3.0 |
| @types/react-dom | 19.3.0 | ^19.3.0 |

Gunakan `npm ci` (bukan `npm install`) agar versi sesuai `package-lock.json`.

## 2. Setup di mesin Windows baru

Semua perintah dijalankan di PowerShell dari root repository, kecuali disebutkan lain.

### 2.1 Buat database `timesheet` dan `timesheet_test`

Contoh memakai role `timesheet_app` (sesuai `.env.example`). Ganti `<password>` dengan password pilihanmu dan pakai nilai yang sama di `.env`.

```powershell
psql -U postgres -c "CREATE ROLE timesheet_app WITH LOGIN PASSWORD '<password>';"
psql -U postgres -c "CREATE DATABASE timesheet OWNER timesheet_app;"
psql -U postgres -c "CREATE DATABASE timesheet_test OWNER timesheet_app;"
```

Jika role sudah ada, lewati perintah pertama. Tabel dibuat oleh Flyway saat backend start, jadi tidak perlu membuat tabel manual.

> `timesheet_test` disiapkan untuk test integrasi backend. Saat README ini ditulis, folder `backend/src/test` belum berisi file test dan belum ada konfigurasi yang menunjuk ke `timesheet_test`. Lihat [`docs/DECISIONS.md`](docs/DECISIONS.md).

### 2.2 Salin dan isi `.env`

```powershell
Copy-Item .env.example .env
notepad .env
```

Isi semua nilai (lihat [tabel environment variable](#5-environment-variable)). Tulis nilai tanpa tanda kutip dan tanpa komentar di akhir baris, karena `scripts/run-backend.ps1` membaca file ini baris per baris. `.env` ada di `.gitignore` dan tidak boleh di-commit.

Spring Boot **tidak** membaca `.env` sendiri. Gunakan skrip di langkah berikut agar nilainya terbaca.

### 2.3 Jalankan backend (migration dan seed otomatis)

```powershell
.\scripts\run-backend.ps1
```

Jika PowerShell menolak menjalankan skrip karena execution policy:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\run-backend.ps1
```

Skrip memuat `.env` ke environment variable proses lalu menjalankan `mvn spring-boot:run` di folder `backend`. Saat start:

1. Flyway menjalankan migration `V1__init.sql` (tabel `users`, `projects`, `timesheets`).
2. `DataSeedRunner` membuat akun dan project seed bila tabelnya masih kosong (aman dijalankan ulang).

Backend siap di `http://localhost:8080` (atau `SERVER_PORT`).

### 2.4 Jalankan frontend

Di terminal PowerShell kedua:

```powershell
cd frontend
npm ci
npm run dev
```

Buka alamat yang tercetak oleh Vite (biasanya `http://localhost:5173`). Mode `dev` membaca `frontend/.env.development` (`VITE_USE_MOCK=false`), jadi frontend memakai backend asli. Vite meneruskan `/api` ke `http://localhost:8080` (lihat `frontend/vite.config.ts`). Jika `SERVER_PORT` bukan 8080, ubah target proxy di file itu.

Untuk mencoba UI tanpa backend, set `VITE_USE_MOCK=true` (lihat `frontend/.env.example`). Mode mock memakai data in-memory dan tidak menyentuh database.

### 2.5 Jalankan test backend

```powershell
cd backend
mvn clean test
```

Catatan: pada snapshot repo saat dokumen ini ditulis, `backend/src/test` kosong sehingga Maven tidak punya test untuk dijalankan.

### 2.6 Jalankan build frontend

```powershell
cd frontend
npm run build
```

Perintah ini menjalankan `tsc -b` lalu `vite build`. Hasilnya ada di `frontend/dist/` (di-ignore git). Pemeriksaan lint opsional: `npm run lint`.

### 2.7 Mengulang dari awal (khusus lokal, menghapus data)

Hentikan backend terlebih dahulu. Perintah ini **menghapus seluruh data** di kedua database:

```powershell
psql -U postgres -c "DROP DATABASE IF EXISTS timesheet;"
psql -U postgres -c "DROP DATABASE IF EXISTS timesheet_test;"
psql -U postgres -c "CREATE DATABASE timesheet OWNER timesheet_app;"
psql -U postgres -c "CREATE DATABASE timesheet_test OWNER timesheet_app;"
```

## 3. Akun seed

Seed dibuat saat backend pertama kali start. Password **tidak** ditulis di repo; nilainya diambil dari environment variable yang disebut pada kolom terakhir.

| Nama | Email | Role | Variabel password |
|------|-------|------|-------------------|
| Administrator | `admin@example.com` | ADMIN | `SEED_ADMIN_PASSWORD` |
| Budi Santoso | `user1@example.com` | USER | `SEED_USER_PASSWORD` |
| Siti Rahayu | `user2@example.com` | USER | `SEED_USER_PASSWORD` |

Project seed:

| Kode | Nama | Aktif |
|------|------|-------|
| PROJ-A | Website Perusahaan | Ya |
| PROJ-B | Aplikasi Mobile | Ya |
| PROJ-C | Sistem Akuntansi | Ya |
| PROJ-D | Migrasi Cloud | Ya |
| PROJ-E | Project Tidak Aktif | Tidak |

Aturan seed:

- Akun dibuat hanya jika tabel `users` kosong; project dibuat hanya jika tabel `projects` kosong. Menjalankan backend lagi tidak menggandakan data.
- Karena itu, mengubah `SEED_*_PASSWORD` setelah seed berjalan **tidak** mengubah password akun yang sudah ada. Untuk mengganti, buat ulang database (bagian 2.7).
- Jika variabel tidak diisi, `application.properties` memakai nilai default untuk pengembangan lokal. Selalu isi nilai sendiri di `.env`.

## 4. Mekanisme sesi

Bagian ini menjadi acuan FR-AUTH-02.

- **Tipe sesi:** `HttpSession` milik Spring Security, dikirim lewat cookie `JSESSIONID` (tanpa JWT dan tanpa SSO).
- **Atribut cookie:** `HttpOnly`, `SameSite=Lax`, `Secure=false` (hanya cocok untuk HTTP lokal).
- **Login** (`POST /api/auth/login`): kredensial diperiksa dengan BCrypt. Sesi lama (jika ada) dibatalkan dan sesi baru dibuat. Email tidak terdaftar dan password salah mendapat pesan sama: `Email atau password salah` (401). Akun nonaktif ditolak dengan `Akun tidak aktif` (401).
- **Logout** (`POST /api/auth/logout`): sesi di server dibatalkan (`invalidate`) dan respons `204`. Request berikutnya dengan cookie lama ditolak `401`.
- **Pemeriksaan per request:** `ReauthenticationFilter` memuat ulang user dari database di setiap request. Jika user tidak ada atau `active = false`, sesi dibatalkan dan respons `401` dengan pesan `Akun tidak aktif`. Jadi penonaktifan akun berlaku pada request berikutnya tanpa menunggu sesi habis.
- **Penyimpanan sesi:** di memori server. Restart backend menghapus semua sesi dan semua user harus login ulang.
- **Role:** diambil saat login dan disimpan di sesi. Perubahan role oleh Admin berlaku setelah user login ulang (lihat [`docs/DECISIONS.md`](docs/DECISIONS.md)).

## 5. Environment variable

Backend membaca variabel berikut (didefinisikan di `backend/src/main/resources/application.properties`). Nilai contoh fiktif ada di `.env.example`.

| Variabel | Fungsi | Nilai default bila kosong |
|----------|--------|---------------------------|
| `DB_URL` | JDBC URL PostgreSQL | `jdbc:postgresql://localhost:5432/timesheet` |
| `DB_USER` | User database | kosong (wajib diisi) |
| `DB_PASSWORD` | Password database | kosong (wajib diisi) |
| `SERVER_PORT` | Port HTTP backend | `8080` |
| `SEED_ADMIN_PASSWORD` | Password akun seed admin | default dev di `application.properties` |
| `SEED_USER_PASSWORD` | Password akun seed `user1` dan `user2` | default dev di `application.properties` |

Frontend (Vite):

| Variabel | Fungsi | Nilai |
|----------|--------|-------|
| `VITE_USE_MOCK` | `true` memakai mock API in-memory; selain itu memakai backend asli | `frontend/.env.development` berisi `false` |

## 6. Struktur folder

```
.
├── AGENTS.md                  Aturan kerja proyek
├── README.md
├── .env.example               Contoh konfigurasi (nilai fiktif)
├── .gitignore
├── docs/
│   ├── PRD.md                 Kebutuhan produk
│   ├── PLAN.md                Fase dan keputusan awal
│   ├── API_CONTRACT.md        Kontrak API lengkap
│   ├── API_AND_DATA.md        Ringkasan API dan model data
│   ├── TESTING.md             Acceptance test AT-01..AT-05, AT-10
│   ├── DECISIONS.md           Keputusan teknis dan keterbatasan
│   └── PROMPT_LOG.md          Log prompt AI per fase
├── scripts/
│   ├── run-backend.ps1        Jalankan backend dengan .env (Windows)
│   └── run-backend.sh         Versi bash
├── backend/                   Java 17 + Spring Boot (Maven)
│   ├── pom.xml
│   └── src/main/
│       ├── java/com/example/timesheet/
│       │   ├── api/           Presentation: controller dan DTO
│       │   ├── service/       Logic bisnis dan transaksi
│       │   ├── persistence/   Entity JPA dan repository
│       │   └── config/        Security, seed, sumber data rekap
│       └── resources/
│           ├── application.properties
│           └── db/migration/  Migration Flyway (V1__init.sql)
└── frontend/                  React + TypeScript + Vite
    └── src/
        ├── api/               HttpApi (backend asli) dan MockApi
        ├── components/
        ├── context/           AuthContext
        ├── pages/             Login, Users, Timesheet, Report
        └── utils/
```

Folder `cdc-worker/` (CDC opsional) belum ada.

## 7. Dokumentasi API

- Kontrak lengkap: [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md). Ringkasan: [`docs/API_AND_DATA.md`](docs/API_AND_DATA.md).
- OpenAPI JSON saat backend berjalan: `http://localhost:8080/v3/api-docs`
- Swagger UI saat backend berjalan: `http://localhost:8080/swagger-ui.html`
- Berkas statis [`docs/openapi.json`](docs/openapi.json): **belum ada di repo.** Buat dengan perintah berikut saat backend berjalan, lalu commit hasilnya.

```powershell
Invoke-WebRequest http://localhost:8080/v3/api-docs -OutFile docs\openapi.json
```

## 8. Dokumen lain

| Dokumen | Isi |
|---------|-----|
| [`docs/TESTING.md`](docs/TESTING.md) | Langkah dan hasil acceptance test |
| [`docs/DECISIONS.md`](docs/DECISIONS.md) | Keputusan teknis dan keterbatasan yang diketahui |
| [`docs/PROMPT_LOG.md`](docs/PROMPT_LOG.md) | Log prompt AI per fase |

## 9. Start Dan Seeder
    
    ## Backend
    cd /Volumes/Workspace/EKSAD/Timesheet1
    bash scripts/run-backend.sh

    ## Frontend
    cd /Volumes/Workspace/EKSAD/Timesheet1/frontend
    npm run dev

    ## cek seedpw exam
    cd /Volumes/Workspace/EKSAD/Timesheet1
    grep SEED .env

    ## Add New Admin (CLI) / Gui (ok)
        cd backend/src/main/resources/db/migration
        cat > V2__seed_admin.sql << 'EOF'
        INSERT INTO users (name, email, password_hash, role, active)
        VALUES (
            'Administrator',
            'admin@gmail.com',
            '$2a$10$7gCN/EZ2yN0m/HwYoH8dR.mwS0m7yrWXVUzTrk/tK2fcpcscfHJAW',
            'ADMIN',
            TRUE
        )
        ON CONFLICT (email) DO NOTHING;
        EOF
        ls

        UPDATE users
    SET name = 'Nama Baru',
        email = 'emailbaru@contoh.com',
        password_hash = '<HASH_BCRYPT_BARU>',
        updated_at = CURRENT_TIMESTAMP
    WHERE email = 'admin@contoh.com' AND role = 'ADMIN';