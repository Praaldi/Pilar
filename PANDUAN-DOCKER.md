# Menjalankan PILAR dengan Docker

## Persiapan
Pasang Git dan Docker Desktop, lalu buka Docker Desktop.

## Langkah (Command Prompt)
1. Ambil kode:

       git clone -b docker-online https://github.com/Praaldi/Pilar.git pilar-online
       cd pilar-online

2. Buat file `.env` (cukup sekali):

       powershell -NoProfile -Command "function acak{[guid]::NewGuid().ToString('N')}; Set-Content -Encoding ascii .env ('DB_PASSWORD='+(acak)),('DB_ROOT_PASSWORD='+(acak)),('JWT_SECRET='+(acak)+(acak))"

3. Jalankan:

       docker compose up -d --build
       docker compose ps

4. Buka http://localhost:3000 (website) dan http://localhost:8080 (phpMyAdmin, user `pilar`, password lihat `DB_PASSWORD` di `.env`).

## Akun demo (opsional)
    docker compose exec -e NODE_ENV=development -e ALLOW_REMOTE_DEMO_SEED=true web node back-end/scripts/seedDemo.js

Password demo terlihat publik. Jangan aktifkan akun admin demo di website yang online.

## Isi proyek
- `Dockerfile`: resep image website
- `docker-compose.yml`: kontainer web, db, phpmyadmin, dan volume
- `back-end/`: server Node.js
- `docs/ERD/`: skema dan data awal database

## Berhenti
    docker compose down

Jangan tambahkan `-v`, karena data database dan foto akan terhapus.

## Online
Minta pemilik domain menyiapkan tunnel Cloudflare. Token tunnel dikirim pribadi, jangan disimpan di GitHub.
