# Panduan Admin — Laman SK Darau

Panduan ringkas untuk cikgu/staf urus website sekolah. **Tak perlu tahu coding.**

---

## 1. Cara Log Masuk

1. Buka pelayar (Chrome/Safari), pergi: **https://sk-darau-web.vercel.app/admin**
2. Masukkan **e-mel** + **kata laluan** admin
3. Klik **Log Masuk** → masuk ke panel

> Lupa kata laluan? Reset di Supabase (Authentication → Users) atau minta orang IT.
> **Jangan kongsi kata laluan** dengan orang luar.

---

## 2. Bahagian utama panel (tab)

### 📢 Makluman
Pengumuman yang papar di website (bahagian "Makluman Terkini").
- **Tambah**: isi tajuk, pilih **Untuk Siapa** (Ibu Bapa / Awam), tarikh, label (cth "Penting"), warna → klik **Tambah Makluman**
- **Edit**: klik **Edit** pada senarai → ubah → **Simpan Perubahan**
- **Padam**: klik **Padam**
- Perubahan **terus nampak** di website.

### 🖼️ Galeri
Gambar aktiviti sekolah (bahagian "Galeri Sekolah").
- Isi **tajuk** + **subtajuk** + **tag** (cth "Sukan")
- **Muat naik gambar** (JPG/PNG) — atau biar kosong guna emoji
- Klik **Tambah ke Galeri**
- Nak buang: klik **Padam**

### 👥 Warga — gambar di hero laman utama
Bahagian paling atas laman utama (hero) memaparkan **Guru Besar** di tengah dan **Penolong Kanan** di kiri/kanan, bertukar sendiri setiap 2.6 saat (boleh leret kiri/kanan di telefon).
- Di tab **Warga**, tambah warga dengan **Kategori** = *Guru Besar* atau *Penolong Kanan*
- **Jawatan** menentukan warna & label tab: *PK Pentadbiran* (kuning), *PK HEM* (merah), *PK Kokurikulum* (hijau), *PK Pendidikan Khas* (biru langit)
- **Gambar paling cantik**: PNG **berlatar telus** (buang latar dahulu dengan remove.bg atau Canva) → dipapar sebagai "potongan" dengan garis putih
- Foto JPG biasa juga boleh → dipapar dalam bingkai bulat-segi
- Belum ada gambar? Logo sekolah dipapar sebagai ganti — tukar bila-bila masa
- Langit di slaid Guru Besar bertukar sendiri ikut waktu di Sabah (pagi → malam)
- Kad **Kejayaan** (tab Kejayaan) & **Acara** (tarikh akan datang dikira detik) juga dipapar di laman utama

### ✉️ Mesej
Mesej dari orang ramai (borang "Hubungi Kami" di website).
- Senarai semua mesej + e-mel + telefon
- Klik e-mel untuk balas terus
- **Tanda sudah baca** / **Padam**

### ⚙️ Tetapan
- **Pautan Portal**: letak URL untuk 4 kad portal (e-Kurikulum, HEM, DeLIMA, Kokurikulum)
- **Statistik**: tukar nombor di bahagian atas (tahun, kod sekolah, dll)
- **Maklumat Sekolah**: telefon, e-mel, alamat, waktu operasi
- Klik **Simpan** selepas ubah

---

## 3. Perkara penting

- ✅ **Semua perubahan content terus live** — tak perlu buat apa-apa lagi
- ✅ Website automatik **selamat** — orang ramai tak boleh edit
- ✅ Boleh guna dari **telefon** atau komputer
- ⚠️ **Log Keluar** selepas guna (terutama komputer kongsi) — butang kanan atas
- ⚠️ Gambar — guna saiz munasabah (bawah 2MB) supaya laju

---

## 4. Soalan biasa

**Q: Saya tukar makluman tapi tak nampak?**
Refresh halaman website (tarik turun / F5).

**Q: Boleh ada lebih satu akaun admin?**
Boleh — tambah user baru di Supabase (Authentication → Users).

**Q: Website tetap jalan kalau saya tak update?**
Ya. Content kekal sampai kau ubah.

---

Laman awam: **https://sk-darau-web.vercel.app**
Panel admin: **https://sk-darau-web.vercel.app/admin**
