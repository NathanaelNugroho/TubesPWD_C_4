'use strict';

/* Keranjang (keranjang.xhtml) */
/* Memuat keranjang, menghitung pilihan, dan menangani aksi pinjam atau hapus. */
async function initKeranjang() {
  let items = [];

  /* Menentukan apakah item dapat dipilih untuk dipinjam. */
  const usable = i => !+i.dipinjam && i.tersedia > 0;

  /* Menghitung total pilihan, memperbarui ringkasan, dan status tombol aksi. */
  const sum = () => {
    const sel = $$('.chk:checked').map(c => items.find(i => i.isbn === c.value));
    $('#sumList').innerHTML = sel.length ? sel.map(i => `<li>${esc(i.judul)}</li>`).join('') : '<li class="muted">-</li>';
    $('#total').textContent = sel.length;
    $('#btnPinjam').disabled = !sel.length;
    $('#btnDelAll').disabled = !sel.length;
    const n = $$('.chk:not(:disabled)').length; $('#chkAll').checked = n > 0 && sel.length === n;
  };

  /* Membuat ulang daftar item keranjang dan memasang handler checkbox. */
  const draw = () => {
    $('#items').innerHTML = items.length ? items.map(i => `<div class="card item"><input class="chk" type="checkbox" value="${esc(i.isbn)}" ${usable(i) ? '' : 'disabled="disabled"'}/>
      <div class="thumb">${cover(i.cover_url, i.judul)}</div>
      <div class="grow" style="flex:1"><div class="a">${esc(i.penulis || '')}</div><div class="t">${esc(i.judul)}</div>
      ${+i.dipinjam ? '<div class="warn">Kamu masih meminjam buku ini.</div>' : i.tersedia < 1 ? '<div class="warn">Lisensi habis dipinjam orang lain.</div>' : ''}</div>
      <button type="button" class="icon-btn del-item" value="${esc(i.isbn)}" title="Hapus"><img src="images/icons/trash.svg" width="18" height="18" alt="Hapus" /></button></div>`).join('')
      : '<div class="card empty">Keranjang masih kosong. <a href="index.xhtml">Cari buku</a></div>';
    $$('.chk').forEach(c => c.onchange = sum); sum();
  };

  /* Mengambil isi keranjang serta batas durasi dari server. */
  async function load() {
    const r = await api('keranjang.php'); renderNav(r.user); items = r.items; setCart(items.length);
    $('#hari').innerHTML = Array.from({ length: r.max_hari }, (_, k) => r.max_hari - k).map(n => `<option value="${n}">${n} hari</option>`).join('');
    draw();
  }

  /* Memilih atau membatalkan pilihan semua buku yang masih dapat dipinjam. */
  $('#chkAll').onchange = e => { $$('.chk:not(:disabled)').forEach(c => c.checked = e.target.checked); sum(); };

  /* Menghapus semua buku yang sedang dicentang dari keranjang. */
  $('#btnDelAll').onclick = async () => {
    const isbn = $$('.chk:checked').map(c => c.value);
    if (!isbn.length) return;
    $('#btnDelAll').disabled = true;
    const r = await api('keranjang.php', { action: 'hapus', isbn });
    r.ok ? load() : (toast(r.error, 1), sum());
  };

  /* Menghapus satu buku dari keranjang melalui tombol pada barisnya. */
  $('#items').onclick = async e => {
    const b = e.target.closest('.del-item'); if (!b) return;
    const r = await api('keranjang.php', { action: 'hapus', isbn: [b.value] }); r.ok ? load() : toast(r.error, 1);
  };

  /* Mengirim permintaan pinjam untuk buku terpilih dengan durasi yang dipilih. */
  $('#btnPinjam').onclick = async () => {
    const isbn = $$('.chk:checked').map(c => c.value);
    $('#btnPinjam').disabled = true;
    const r = await api('keranjang.php', { action: 'pinjam', isbn, hari: $('#hari').value });
    if (r.ok) { toast(r.message); setTimeout(() => location.href = 'riwayat.xhtml', 1000); } else { toast(r.error, 1); load(); }
  };
  load();
}

/* Mulai menyiapkan keranjang setelah dokumen selesai dimuat. */
document.addEventListener('DOMContentLoaded', initKeranjang);
