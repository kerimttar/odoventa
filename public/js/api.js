const API_BASE = '/api';

const api = {
    getToken() {
        return localStorage.getItem('odoventa_token') || sessionStorage.getItem('odoventa_token');
    },

    setSession(token, user, remember = true) {
        this.clearSession();
        const storage = remember ? localStorage : sessionStorage;
        storage.setItem('odoventa_token', token);
        storage.setItem('odoventa_user', JSON.stringify(user));
    },

    clearSession() {
        localStorage.removeItem('odoventa_token');
        localStorage.removeItem('odoventa_user');
        sessionStorage.removeItem('odoventa_token');
        sessionStorage.removeItem('odoventa_user');
    },

    getUser() {
        const userStr = localStorage.getItem('odoventa_user') || sessionStorage.getItem('odoventa_user');
        return userStr ? JSON.parse(userStr) : null;
    },

    async request(endpoint, options = {}) {
        const token = this.getToken();
        const headers = {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...options.headers
        };

        const response = await fetch(`${API_BASE}${endpoint}`, {
            ...options,
            headers
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            if (response.status === 401 && !endpoint.includes('/auth/login')) {
                this.clearSession();
                window.location.href = '/index.html';
            }
            const err = new Error(data.error || 'Bir hata oluştu.');
            err.status = response.status;
            err.data = data;
            throw err;
        }

        return data;
    },

    get(endpoint) {
        return this.request(endpoint, { method: 'GET' });
    },

    post(endpoint, body) {
        return this.request(endpoint, {
            method: 'POST',
            body: JSON.stringify(body)
        });
    },

    put(endpoint, body) {
        return this.request(endpoint, {
            method: 'PUT',
            body: JSON.stringify(body)
        });
    },

    patch(endpoint, body = {}) {
        return this.request(endpoint, {
            method: 'PATCH',
            body: JSON.stringify(body)
        });
    },

    delete(endpoint) {
        return this.request(endpoint, { method: 'DELETE' });
    }
};