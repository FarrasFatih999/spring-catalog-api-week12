# Jawaban Pertanyaan JWT (Pertemuan 12)

## Question 1: Mengapa JWT lebih baik daripada session-based authentication?

JWT tidak selalu lebih baik, tetapi lebih cocok untuk kondisi tertentu, terutama REST API dengan frontend yang terpisah dari backend.

- **Stateless.** Server tidak perlu menyimpan sesi. Semua informasi yang dibutuhkan (username, waktu terbit, waktu kedaluwarsa) ada di dalam token dan diverifikasi lewat signature. Di proyek ini, `SecurityConfig` memakai `SessionCreationPolicy.STATELESS`.
- **Mudah di-scale.** Jika backend dijalankan di beberapa server, semuanya dapat memvalidasi token dengan secret yang sama. Pada session-based, sesi harus dibagi antar server (sticky session atau penyimpanan sesi bersama seperti Redis).
- **Cocok untuk frontend terpisah.** Frontend (`localhost:5500`) dan backend (`localhost:8081`) berbeda origin. Token dikirim lewat header `Authorization`, tanpa bergantung pada cookie sesi.
- **Cocok untuk banyak jenis klien.** Browser, aplikasi mobile, dan layanan lain dapat memakai mekanisme yang sama.

**Kekurangan JWT:** token sulit dicabut sebelum kedaluwarsa (lihat Question 5), dan ukurannya lebih besar daripada session ID. Session-based lebih mudah untuk logout dan pencabutan akses karena server memegang kendali penuh atas sesi.

## Question 2: Mengapa secret key harus disimpan di environment variable, bukan di application.properties?

Siapa pun yang mengetahui secret dapat **membuat token palsu yang dianggap valid** oleh server. Karena itu secret harus dijaga seperti password.

- `application.properties` ikut masuk ke Git dan GitHub. Jika secret ditulis langsung di dalamnya, secret terbaca oleh semua orang yang dapat melihat repository, dan tetap ada di riwayat commit walaupun nanti dihapus.
- Environment variable berada di luar kode. Nilainya tidak ikut ter-commit, dan setiap lingkungan (laptop, server uji, produksi) dapat memakai secret berbeda tanpa mengubah kode.

Pada proyek ini, `application.properties` hanya berisi placeholder:

```properties
app.jwt.secret=${JWT_SECRET}
```

Nilai aslinya diisi saat aplikasi dijalankan dari environment variable `JWT_SECRET`. Dengan begitu file konfigurasi aman di-commit.

Catatan: Base64 hanya encoding, bukan enkripsi. Menyimpan secret dalam bentuk Base64 di file tidak membuatnya aman.

## Question 3: Mengapa JwtAuthenticationFilter harus berjalan sebelum UsernamePasswordAuthenticationFilter?

Spring Security memproses request melalui **rantai filter yang berurutan**, dan keputusan akses diambil setelah filter-filter autentikasi. Karena itu identitas pengguna harus sudah terisi sebelum request sampai ke tahap otorisasi.

- `JwtAuthenticationFilter` membaca token dari header, memvalidasinya, lalu mengisi `SecurityContext` dengan objek `Authentication`.
- `UsernamePasswordAuthenticationFilter` adalah filter bawaan untuk login berbasis form (username dan password). Posisinya dalam rantai dipakai sebagai titik acuan.

Pada kode proyek ini:

```java
.addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);
```

Dengan urutan ini, saat request mencapai aturan `.authenticated()`, `SecurityContext` sudah berisi identitas dari token. Jika filter JWT berjalan terlambat atau tidak dipasang, request yang membawa token valid tetap dianggap anonim dan ditolak dengan status 401.

## Question 4: Mengapa endpoint `/api/auth/**` harus public, sedangkan `/api/products/**` harus authenticated?

- **`/api/auth/**` harus public** karena endpoint ini adalah pintu untuk mendapatkan token. Pengguna yang belum login belum memiliki token. Jika endpoint login sendiri mewajibkan token, tidak ada yang dapat masuk.
- **`/api/products/**` harus authenticated** karena berisi data dan operasi yang perlu dilindungi: membaca, menambah, mengubah, dan menghapus produk. Tanpa proteksi, siapa pun yang mengetahui URL-nya dapat mengubah data.

Pada `SecurityConfig`:

```java
.requestMatchers("/api/auth/**").permitAll()
.requestMatchers("/api/products/**").authenticated()
```

Request `OPTIONS` (preflight CORS) juga dibuat public karena browser mengirimnya tanpa token sebelum request yang sebenarnya.

## Question 5: Mengapa token yang sudah dikirim dari browser masih valid setelah logout di frontend?

Logout di frontend hanya **menghapus token dari browser**:

```javascript
localStorage.removeItem('jwtToken');
```

Server tidak diberi tahu dan tidak menyimpan apa pun tentang token tersebut.

Validitas token ditentukan oleh dua hal saja: **signature** cocok dengan secret, dan **waktu kedaluwarsa** belum terlewati (24 jam pada proyek ini). Keduanya tidak berubah ketika pengguna menekan tombol Keluar. Selama token masih tersimpan atau tersalin di tempat lain (misalnya Postman, atau di tangan pihak yang mencurinya), server tetap menerimanya sampai kedaluwarsa.

Ini konsekuensi langsung dari sifat stateless JWT. Cara mengatasinya pada aplikasi nyata:

- masa berlaku token dibuat pendek dan dipadukan dengan refresh token;
- server menyimpan daftar token yang dicabut (blacklist), dengan konsekuensi tidak lagi sepenuhnya stateless;
- secret diganti, sehingga semua token lama tidak valid (berdampak ke semua pengguna).

**Pembuktian:** login, salin token dari Local Storage, klik Keluar, lalu gunakan token itu di Postman untuk `GET /api/products`. Hasilnya tetap `200 OK`.
