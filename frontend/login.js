const AUTH_URL = 'http://localhost:8081/api/auth/login';

const loginForm = document.getElementById('loginForm');
const loginButton = document.getElementById('loginButton');
const loginMessage = document.getElementById('loginMessage');

// Sudah punya token? Langsung ke halaman katalog.
if (localStorage.getItem('jwtToken')) {
    window.location.replace('index.html');
}

loginForm.addEventListener('submit', async event => {
    event.preventDefault();
    loginMessage.hidden = true;
    loginButton.disabled = true;

    const credentials = {
        username: document.getElementById('username').value.trim(),
        password: document.getElementById('password').value
    };

    try {
        const response = await fetch(AUTH_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(credentials)
        });

        if (!response.ok) {
            throw new Error(response.status === 401
                ? 'Username atau password salah.'
                : `Login gagal (HTTP ${response.status}).`);
        }

        const auth = await response.json();
        localStorage.setItem('jwtToken', auth.token);
        window.location.replace('index.html');
    } catch (error) {
        // TypeError dari fetch berarti backend tidak terjangkau (mati / CORS).
        loginMessage.textContent = error instanceof TypeError
            ? 'Backend tidak dapat dihubungi. Pastikan server berjalan di port 8081.'
            : error.message;
        loginMessage.hidden = false;
    } finally {
        loginButton.disabled = false;
    }
});
