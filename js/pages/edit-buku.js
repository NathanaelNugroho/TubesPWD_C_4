'use strict';

/* Update buku, khusus staff (edit-buku.xhtml?isbn=...) */
/* Memuat data buku, mengisi formulir, dan mengirim perubahan ke server. */
async function initEdit() {
  const url = 'edit-buku.php?isbn=' + encodeURIComponent(new URLSearchParams(location.search).get('isbn') || '');
  const form = $('#bookForm'), btn = $('#bookForm button[type="submit"]');

  /* Mengambil data buku dan mengisikan nilainya ke kontrol formulir yang tersedia. */
  async function load() {
    const r = await api(url);
    if (!r.ok) { btn.disabled = true; toast(r.error, 1); return r; }
    form.reset();
    for (const k in r.buku) { const el = $('#' + k); if (el) el.value = r.buku[k] == null ? '' : r.buku[k]; }
    return r;
  }

  /* Menangani penyimpanan formulir dan mencegah pengiriman halaman bawaan browser. */
  form.onsubmit = async e => {
    e.preventDefault();
    btn.disabled = true;
    const x = await api('edit-buku.php', new FormData(form));
    btn.disabled = false;
    if (x.ok) { toast(x.message); load(); } else toast(x.error, 1);
  };
  const r = await load();
  const u = r.user || (await api('login.php')).user; renderNav(u);
}

/* Mulai menyiapkan halaman edit setelah dokumen selesai dimuat. */
document.addEventListener('DOMContentLoaded', initEdit);
