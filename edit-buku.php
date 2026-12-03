<?php

/* Update buku (khusus staff). GET: data buku untuk mengisi form. POST: simpan perubahan.
   ISBN adalah primary key sehingga tidak bisa diubah. */
require 'config.php';

/* Tolak akses selain staff sebelum mengambil atau mengubah data buku. */
need_staff();

/* Ambil informasi buku beserta penulis, penerbit, dan kategorinya. */
$isbn = trim($_REQUEST['isbn'] ?? '');
$b = q('SELECT b.isbn, b.judul, b.edisi, b.halaman, b.cover_url, b.file_url, b.format, b.license, p.nama_penerbit AS penerbit, ' . AUTHORS . " AS penulis,
        (SELECT GROUP_CONCAT(k.nama_kategori ORDER BY k.nama_kategori SEPARATOR ', ') FROM kategori_buku kb JOIN kategori k ON k.id_kategori=kb.id_kategori WHERE kb.isbn=b.isbn) AS kategori
        FROM buku b JOIN penerbit p ON p.id_penerbit=b.id_penerbit WHERE b.isbn=?", [$isbn])->fetch();
if (!$b) fail('Buku tidak ditemukan.', 404);

/* Untuk permintaan GET, kembalikan data yang aman digunakan untuk mengisi formulir. */
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {

    // path file lokal tidak dikirim ke form; hanya URL eksternal yang ditampilkan
    foreach (['cover_url', 'file_url'] as $k) if (!preg_match('#^https?:// #i', (string)$b[$k])) $b[$k] = '';
    ok(['buku' => $b]);
}

/* Ambil nilai formulir dan ubah daftar penulis/kategori menjadi data unik. */
$judul = trim($_POST['judul'] ?? ''); $pnb = trim($_POST['penerbit'] ?? '');
$edisi = ($_POST['edisi'] ?? '') !== '' ? (int)$_POST['edisi'] : null;
$hal = (int)($_POST['halaman'] ?? 0); $lic = (int)($_POST['license'] ?? 0);
$fmt = $_POST['format'] ?? '';
$split = fn($s) => array_values(array_unique(array_filter(array_map('trim', explode(',', $s)), 'strlen')));
$penulis = $split($_POST['penulis'] ?? ''); $kategori = $split($_POST['kategori'] ?? '');

/* Validasi kolom wajib, jumlah halaman/lisensi, dan format buku yang didukung. */
if ($judul === '' || $pnb === '' || !$penulis) fail('Judul, penulis, dan penerbit wajib diisi.', 422);
if ($hal < 1) fail('Jumlah halaman tidak valid.', 422);
if ($lic < 1) fail('Jumlah lisensi minimal 1 (jumlah orang yang bisa meminjam bersamaan).', 422);
if (!in_array($fmt, ['pdf', 'epub'], true)) fail('Format harus pdf atau epub.', 422);
$aktif = (int)q("SELECT COUNT(*) FROM detail_pinjam d JOIN pinjam j ON j.id_pinjam=d.id_pinjam
                 WHERE d.isbn=? AND j.status='aktif'", [$isbn])->fetchColumn();
if ($lic < $aktif) fail("Lisensi tidak boleh kurang dari $aktif karena buku sedang dipinjam $aktif orang.", 409);

/* Menerima URL baru hanya jika kosong, tidak berubah, atau menggunakan HTTP(S). */
$urlBaru = function ($k) use ($b) {
    $v = trim($_POST[$k] ?? '');
    if ($v === '' || $v === $b[$k]) return null;
    if (!preg_match('#^https?:// #i', $v)) fail('URL harus diawali http:// atau https:// .', 422);
    return $v;
};
$coverUrl = $urlBaru('cover_url'); $fileUrl = $urlBaru('file_url');

/* Pastikan perubahan format disertai file buku baru yang sesuai. */
$adaFile = !empty($_FILES['file']) && $_FILES['file']['error'] !== UPLOAD_ERR_NO_FILE;
if ($fmt !== $b['format'] && !$adaFile && !$fileUrl) fail('Format diubah: unggah file buku baru atau isi URL file baru.', 422);
$coverUp = save_upload('cover', 'images/covers', ['jpg', 'jpeg', 'png', 'webp', 'gif'], 3, $isbn);
$fileUp = save_upload('file', 'books', [$fmt], 50, $isbn);
$cover = $coverUp ?: ($coverUrl ?: $b['cover_url']);
$file = $fileUp ?: ($fileUrl ?: $b['file_url']);

/* Simpan perubahan buku dan relasi penulis/kategori dalam satu transaksi. */
$pdo->beginTransaction();
try {
    q('INSERT IGNORE INTO penerbit(nama_penerbit) VALUES(?)', [$pnb]);
    $idp = q('SELECT id_penerbit FROM penerbit WHERE nama_penerbit=?', [$pnb])->fetchColumn();
    q('UPDATE buku SET judul=?, edisi=?, id_penerbit=?, halaman=?, cover_url=?, file_url=?, format=?, license=? WHERE isbn=?',
      [$judul, $edisi, $idp, $hal, $cover, $file, $fmt, $lic, $isbn]);
    q('DELETE FROM tulis_buku WHERE isbn=?', [$isbn]);
    foreach ($penulis as $n) {
        $id = q('SELECT id_penulis FROM penulis WHERE nama_penulis=? LIMIT 1', [$n])->fetchColumn();
        if (!$id) { q('INSERT INTO penulis(nama_penulis) VALUES(?)', [$n]); $id = $pdo->lastInsertId(); }
        q('INSERT IGNORE INTO tulis_buku(id_penulis, isbn) VALUES(?,?)', [$id, $isbn]);
    }
    q('DELETE FROM kategori_buku WHERE isbn=?', [$isbn]);
    foreach ($kategori as $n) {
        q('INSERT IGNORE INTO kategori(nama_kategori) VALUES(?)', [$n]);
        $id = q('SELECT id_kategori FROM kategori WHERE nama_kategori=?', [$n])->fetchColumn();
        q('INSERT IGNORE INTO kategori_buku(id_kategori, isbn) VALUES(?,?)', [$id, $isbn]);
    }

    // progres baca tidak boleh melebihi jumlah halaman yang baru
    q('UPDATE progres SET halaman_terakhir=? WHERE isbn=? AND halaman_terakhir>?', [$hal, $isbn, $hal]);
    $pdo->commit();
} catch (Exception $e) {
    $pdo->rollBack(); hapus_lokal($coverUp); hapus_lokal($fileUp);
    fail('Gagal memperbarui buku: ' . $e->getMessage(), 500);
}

/* Hapus berkas lama hanya setelah perubahan database berhasil disimpan. */
if ($cover !== $b['cover_url']) hapus_lokal($b['cover_url']);
if ($file !== $b['file_url']) hapus_lokal($b['file_url']);
ok(['message' => 'Buku "' . $judul . '" berhasil diperbarui.']);
