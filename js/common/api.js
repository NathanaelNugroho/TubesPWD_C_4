'use strict';

/* Mengirim permintaan API ke endpoint PHP, memakai GET tanpa data dan POST jika ada data. */
async function api(url, data) {

  /* Selalu sertakan cookie sesi agar server mengenali pengguna yang sedang login. */
  const o = { credentials: 'same-origin' };

  /* Ubah data objek menjadi FormData; FormData yang sudah ada dipakai langsung. */
  if (data) { o.method = 'POST'; o.body = data instanceof FormData ? data : objFD(data); }
  let r, j;

  /* Ambil respons JSON; berikan pesan koneksi yang ramah jika server tidak terjangkau. */
  try { r = await fetch(url, o); j = await r.json(); }
  catch (e) { return { ok: false, error: 'Tidak bisa terhubung ke server. Pastikan Apache & MySQL XAMPP aktif dan halaman dibuka lewat http:// localhost/.' }; }

  /* Arahkan pengguna ke halaman yang sesuai jika sesi tidak login atau akses ditolak. */
  if (r.status === 401) { location.href = 'login.xhtml'; return never(); }
  if (r.status === 403) { location.href = 'index.xhtml'; return never(); }

  /* Kembalikan objek JSON dari endpoint kepada pemanggil. */
  return j;
}
