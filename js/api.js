// Helper fetch yang otomatis menyertakan JWT dari localStorage.
// Jika token tidak valid/kedaluwarsa (401), sesi dibersihkan dan user diarahkan ke login.
function authFetch(url, options = {}) {
  const opts = Object.assign({}, options, {
    headers: Object.assign({}, options.headers || {})
  });

  const token = localStorage.getItem('pilar_token');
  if (token) {
    opts.headers.Authorization = `Bearer ${token}`;
  }

  return fetch(url, opts).then((res) => {
    if (res.status === 401) {
      localStorage.removeItem('pilar_token');
      localStorage.removeItem('pilar_session');
      window.location.href = 'login.html';
    }
    return res;
  });
}
