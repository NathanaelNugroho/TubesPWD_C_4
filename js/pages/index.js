'use strict';

/* Beranda (index.xhtml): pencarian, daftar buku, sedang dibaca, update & hapus buku (staff) */
/* Membuat markup satu kartu buku beserta tombol yang sesuai untuk member atau staff. */
const card = (b, staff) => {
  const habis = b.tersedia < 1;
  const btn = staff ? ''
    : +b.dipinjam ? '<button class="btn btn-sm" disabled="disabled">Sedang dipinjam</button>'
    : habis ? '<button class="btn btn-sm" disabled="disabled">Lisensi habis</button>'
    : `<button type="button" class="btn btn-sm btn-primary add-btn" value="${esc(b.isbn)}">+ Keranjang</button>`;
  const edit = staff ? `<a class="btn btn-sm btn-primary edit-book" href="edit-buku.xhtml?isbn=${encodeURIComponent(b.isbn)}">Update Buku</a>` : '';
  const del = staff ? `<button type="button" class="btn btn-sm btn-danger del-book" value="${esc(b.isbn)}">Hapus Buku</button>` : '';
  return `<div class="book">${cover(b.cover_url, b.judul)}<div class="book-title">${esc(b.judul)}</div><div class="book-author">${esc(b.penulis || '')}</div><div class="stock ${habis ? 'out' : ''}">Tersedia ${b.tersedia}/${b.license}</div>${btn}${edit}${del}</div>`;
};

/* Memuat dan mengatur pencarian, katalog, progres baca, serta aksi buku di beranda. */
async function initIndex() {
  let q = '', first = true, staff = false, guest = false;

  /* Menampilkan buku terakhir dibaca atau pesan sesuai jenis pengguna dan status progres. */
  const showReading = r => {
    const head = '<div class="eyebrow">SEDANG DIBACA</div>';
    if (guest) { $('#reading').innerHTML = head + '<p class="muted">Login untuk meminjam dan membaca buku.</p>'; return; }
    if (staff) { $('#reading').innerHTML = ''; if (!r) return; }
    if (!r) { $('#reading').innerHTML = head + '<p class="muted">Belum ada buku yang sedang dibaca. Pinjam buku, lalu tekan “Baca” di halaman Riwayat.</p>'; return; }
    const pct = r.halaman ? Math.round(r.halaman_terakhir / r.halaman * 100) : 0;
    $('#reading').innerHTML = `${head}<h3>${esc(r.judul)}</h3><div class="bar"><i style="width:${pct}%"></i></div>
      <p class="muted">Halaman ${r.halaman_terakhir} dari ${r.halaman} (${pct}%)</p><p class="by">— ${esc(r.penulis || '')}</p>
      <a class="btn btn-primary btn-sm" href="baca.xhtml?isbn=${encodeURIComponent(r.isbn)}">Lanjut Baca</a>`;
  };

  /* Mengambil hasil pencarian/katalog dari server dan memperbarui daftar pada halaman. */
  async function load() {
    const r = await api('index.php?q=' + encodeURIComponent(q)); if (!r.ok) return toast(r.error, 1);
    guest = !r.user;
    staff = !guest && r.user.role === 'staff';
    if (first) { first = false; renderNav(r.user); $('#searchForm').onsubmit = e => { e.preventDefault(); q = $('#q').value.trim(); load(); }; }
    const draw = b => card(b, staff);
    $('#popTitle').textContent = r.judul;
    $('#popular').innerHTML = r.populer.length ? r.populer.map(draw).join('') : '<p class="muted">Tidak ada buku yang cocok.</p>';
    show($('#allSec'), r.semua.length > 0); $('#all').innerHTML = r.semua.map(draw).join('');
    showReading(r.reading);
  }

  /* Menambahkan buku terpilih ke keranjang tanpa memuat ulang halaman. */
  document.addEventListener('click', async e => {
    const b = e.target.closest('.add-btn'); if (!b) return;
    b.disabled = true;
    const r = await api('index.php', { action: 'keranjang', isbn: b.value });
    if (r.ok) { toast(r.message); setCart(r.user.cart); $$('.add-btn').filter(x => x.value === b.value).forEach(x => { x.textContent = 'Di keranjang'; x.disabled = true; }); }
    else { toast(r.error, 1); b.disabled = false; }
  });

  /* Hapus buku (khusus staff) */
  /* Meminta konfirmasi lalu menghapus buku melalui endpoint khusus staff. */
  document.addEventListener('click', async e => {
    const b = e.target.closest('.del-book'); if (!b) return;
    const judul = b.closest('.book').querySelector('.book-title').textContent;
    if (!confirm(`Hapus buku "${judul}" secara permanen?\nRiwayat peminjaman dan progres baca buku ini juga akan ikut terhapus.`)) return;
    b.disabled = true;
    const r = await api('hapus-buku.php', { isbn: b.value });
    if (r.ok) { toast(r.message); load(); } else { toast(r.error, 1); b.disabled = false; }
  });

  /* Progres dibarui otomatis oleh pembaca (tab lain): segarkan panel "Sedang Dibaca" saat tab ini aktif lagi */
  /* Memperbarui panel progres ketika pengguna kembali ke tab beranda. */
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState !== 'visible' || first) return;
    const r = await api('index.php?q=' + encodeURIComponent(q)); if (r.ok) showReading(r.reading);
  });
  load();
}

/* Mulai menyiapkan beranda setelah seluruh elemen dokumen tersedia. */
document.addEventListener('DOMContentLoaded', initIndex);
