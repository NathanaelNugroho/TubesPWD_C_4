'use strict';

/* Riwayat peminjaman (riwayat.xhtml) */
/* Memuat riwayat, memfilter status, dan menangani aksi pengembalian buku. */
async function initRiwayat() {

  /* Label yang ditampilkan untuk setiap status peminjaman dari server. */
  const LBL = { dipinjam: 'Sedang Dipinjam', selesai: 'Selesai', segera: 'Segera Jatuh Tempo', terlambat: 'Terlambat' };
  let f = 'semua', first = true, isStaff = false, myId = 0;

  /* Mengambil data sesuai filter dan membuat baris riwayat untuk pengguna. */
  async function load() {
    const r = await api('riwayat.php?filter=' + f);
    if (first) {
      first = false;
      renderNav(r.user);
      isStaff = !!(r.user && r.user.role === 'staff');
      myId = +(r.user && r.user.id_user || 0);
      $('#th-last').textContent = isStaff ? 'PEMINJAM' : 'AKSI';
    }
    $('#rows').innerHTML = r.rows.length ? r.rows.map(x => {
      const sisa = +x.sisa;
      const isMine = +x.id_user === myId;
      const note = x.label === 'selesai' ? 'Dikembalikan ' + fmtDate(x.tanggal_kembali)
        : x.label === 'terlambat' ? 'Terlambat ' + Math.abs(sisa) + ' hari'
        : x.label === 'segera' ? (sisa === 0 ? 'Jatuh tempo hari ini' : sisa + ' hari lagi') : '';
      const borrower = isStaff ? `<b>${esc(x.peminjam || '-')}</b>` : '';
      const act = (x.status === 'aktif' && isMine)
        ? `<a class="btn btn-sm btn-primary" href="baca.xhtml?isbn=${encodeURIComponent(x.isbn)}">Baca</a><button type="button" class="btn btn-sm ret-btn" value="${x.id_pinjam}">Kembalikan</button>`
        : '';
      return `<div class="tr row"><div class="bk"><div class="thumb">${cover(x.cover_url, x.judul)}</div><div><b>${esc(x.judul)}</b><small>${esc(x.penulis || '')}</small></div></div>
        <span>${fmtDate(x.tanggal_pinjam)}</span><span>${fmtDate(x.tanggal_jatuh_tempo)}</span>
        <span class="st st-${x.label}">${LBL[x.label]}${note ? `<small>${note}</small>` : ''}</span>
        <span class="acts">${borrower}${act}</span></div>`;
    }).join('') : '<div class="card empty">Belum ada riwayat peminjaman. <a href="index.xhtml">Cari buku</a></div>';
  }

  /* Mengubah filter status dan memuat ulang daftar riwayat. */
  $('#tabs').onclick = e => { const t = e.target.closest('.tab'); if (!t) return; $$('.tab').forEach(x => x.classList.toggle('active', x === t)); f = t.value; load(); };

  /* Mengonfirmasi dan mengirim aksi pengembalian buku ke server. */
  $('#rows').onclick = async e => {
    const b = e.target.closest('.ret-btn'); if (!b || !confirm('Kembalikan buku ini sekarang?')) return;
    const r = await api('riwayat.php', { action: 'kembali', id: b.value }); r.ok ? (toast(r.message), load()) : toast(r.error, 1);
  };
  load();
}

/* Mulai menyiapkan riwayat setelah dokumen selesai dimuat. */
document.addEventListener('DOMContentLoaded', initRiwayat);
