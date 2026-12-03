'use strict';

/* Tambah buku, khusus staff (tambah-buku.xhtml) */
/* Mengirim formulir buku baru dan menampilkan navigasi staff. */
async function initTambah() {

  /* Mencegah submit bawaan browser dan mengirim data formulir melalui API. */
  $('#bookForm').onsubmit = async e => {
    e.preventDefault();
    const x = await api('tambah-buku.php', new FormData(e.target));
    if (x.ok) { toast(x.message); e.target.reset(); } else toast(x.error, 1);
  };
  const r = await api('tambah-buku.php'); renderNav(r.user);
}

/* Mulai menyiapkan halaman tambah buku setelah dokumen selesai dimuat. */
document.addEventListener('DOMContentLoaded', initTambah);
