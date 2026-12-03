'use strict';

/* Halaman Masuk (login.xhtml) & Daftar (pendaftaran.xhtml) */
/* Mengaktifkan tombol untuk menampilkan atau menyembunyikan password. */
function bindEyes() {
  $$('.eye').forEach(b => b.onclick = () => { const i = $('#' + b.value); i.type = i.type === 'password' ? 'text' : 'password'; });
}

/* Memasang proses login, menampilkan pesan hasil, dan mengalihkan pengguna yang sudah login. */
async function initLogin() {
  bindEyes();
  $('#loginForm').onsubmit = async e => {
    e.preventDefault();
    const r = await api('login.php', new FormData(e.target));
    if (r.ok) location.href = 'index.xhtml'; else { $('#msg').className = 'form-msg'; $('#msg').textContent = r.error; }
  };
  const s = await api('login.php'); if (s.user) location.href = 'index.xhtml';
}

/* Memasang proses pendaftaran dan menampilkan hasil validasi dari server. */
async function initPendaftaran() {
  $('#regForm').onsubmit = async e => {
    e.preventDefault();
    const r = await api('pendaftaran.php', new FormData(e.target)), m = $('#msg');
    m.className = 'form-msg' + (r.ok ? ' good' : ''); m.textContent = r.ok ? r.message : r.error;
    if (r.ok) setTimeout(() => location.href = 'login.xhtml', 1200);
  };
}

/* Menjalankan inisialisasi sesuai halaman autentikasi yang sedang dibuka. */
document.addEventListener('DOMContentLoaded', () => {
  const p = bodyPage();
  if (p === 'login') initLogin(); else if (p === 'pendaftaran') initPendaftaran();
});
