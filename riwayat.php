<?php
require 'config.php';

/* Pastikan pengguna login dan tentukan apakah data riwayat staff atau milik sendiri. */
$u = need_login();
$uid = (int)$u['id_user'];
$isStaff = (($u['role'] ?? '') === 'staff');

/* Arahkan tautan baca lama ke pembaca internal, bukan ke file asli. */
if (isset($_GET['baca'])) { header('Location: baca.xhtml?isbn=' . rawurlencode($_GET['baca'])); exit; }

/* Proses permintaan pengembalian buku yang masih dipinjam oleh pengguna. */
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (($_POST['action'] ?? '') === 'kembali') {$st = q("UPDATE pinjam SET status='dikembalikan', tanggal_kembali=CURDATE()
                 WHERE id_pinjam=? AND id_user=? AND status='aktif'", [(int)($_POST['id'] ?? 0),$uid]);
        if (!$st->rowCount()) fail('Peminjaman tidak ditemukan atau sudah dikembalikan.');
        ok(['message' => 'Buku berhasil dikembalikan.']);
    }
    fail('Aksi tidak dikenal.');
}

/* Menentukan filter status agar daftar dapat menampilkan semua, dipinjam, atau selesai. */
$f =$_GET['filter'] ?? 'semua';
$where =$f === 'dipinjam' ? " AND j.status='aktif'" : ($f === 'selesai' ? " AND j.status='dikembalikan'" : '');

/* Staff melihat riwayat semua pengguna beserta nama peminjam. */
if ($isStaff) {$rows = q("SELECT j.id_pinjam, j.id_user, u.username AS peminjam, b.isbn, b.judul, b.cover_url, " . AUTHORS . " AS penulis,
          j.tanggal_pinjam, j.tanggal_jatuh_tempo, j.tanggal_kembali, j.status,
          DATEDIFF(j.tanggal_jatuh_tempo, CURDATE()) AS sisa,
          CASE WHEN j.status='dikembalikan' THEN 'selesai'
               WHEN j.tanggal_jatuh_tempo < CURDATE() THEN 'terlambat'
               WHEN DATEDIFF(j.tanggal_jatuh_tempo, CURDATE()) <= " . WARN_HARI . " THEN 'segera'
               ELSE 'dipinjam' END AS label
        FROM pinjam j
        JOIN users u ON u.id_user=j.id_user
        JOIN detail_pinjam d ON d.id_pinjam=j.id_pinjam
        JOIN buku b ON b.isbn=d.isbn
        WHERE 1=1 $where
        ORDER BY j.created_at DESC, j.id_pinjam DESC")->fetchAll();
} else {

    /* Member hanya melihat riwayat peminjamannya sendiri. */
    $rows = q("SELECT j.id_pinjam, j.id_user, b.isbn, b.judul, b.cover_url, " . AUTHORS . " AS penulis,
          j.tanggal_pinjam, j.tanggal_jatuh_tempo, j.tanggal_kembali, j.status,
          DATEDIFF(j.tanggal_jatuh_tempo, CURDATE()) AS sisa,
          CASE WHEN j.status='dikembalikan' THEN 'selesai'
               WHEN j.tanggal_jatuh_tempo < CURDATE() THEN 'terlambat'
               WHEN DATEDIFF(j.tanggal_jatuh_tempo, CURDATE()) <= " . WARN_HARI . " THEN 'segera'
               ELSE 'dipinjam' END AS label
        FROM pinjam j
        JOIN detail_pinjam d ON d.id_pinjam=j.id_pinjam
        JOIN buku b ON b.isbn=d.isbn
        WHERE j.id_user=? $where
        ORDER BY j.created_at DESC, j.id_pinjam DESC", [$uid])->fetchAll();
}

/* Kirim hasil riwayat untuk ditampilkan di halaman. */
ok(['rows' => $rows]);
