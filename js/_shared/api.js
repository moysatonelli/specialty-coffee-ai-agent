/**
 * Camada de acesso a dados 100% conectada à API REST + MongoDB.
 * Nenhum produto, categoria, pedido, cupom ou usuário é fixado no frontend:
 * tudo o que aparece na tela vem exclusivamente do banco `specialty_coffee`.
 */
(() => {
    const isHttpSameOrigin = window.location.protocol.startsWith('http') && window.location.port === '3000';
    const CONFIG = {
        API_BASE_URL: window.AROMA_API_URL || (isHttpSameOrigin ? '/api' : 'http://localhost:3000/api')
    };

    const USER_STORAGE_KEY = 'aroma_fogo_user_v1';

    function getCurrentUser() {
        try {
            const raw = localStorage.getItem(USER_STORAGE_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch (_err) {
            return null;
        }
    }

    function setCurrentUser(user) {
        if (!user) localStorage.removeItem(USER_STORAGE_KEY);
        else localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    }

    function logout() {
        localStorage.removeItem(USER_STORAGE_KEY);
    }

    async function apiFetch(path, { method = 'GET', body = null } = {}) {
        const headers = { Accept: 'application/json' };
        if (body !== null) headers['Content-Type'] = 'application/json';

        const currentUser = getCurrentUser();
        if (currentUser?._id) {
            headers['x-user-id'] = String(currentUser._id);
        }

        try {
            const response = await fetch(`${CONFIG.API_BASE_URL}${path}`, {
                method,
                headers,
                body: body !== null ? JSON.stringify(body) : undefined
            });

            if (response.status === 404 || response.status === 401) {
                return { source: 'api', data: null, status: response.status };
            }

            if (!response.ok) {
                const errPayload = await response.json().catch(() => ({}));
                return { source: 'api', data: null, status: response.status, error: errPayload.error || `HTTP ${response.status}` };
            }

            const data = await response.json();
            return { source: 'api', data, status: response.status };
        } catch (_err) {
            return { source: 'offline', data: null, status: 0 };
        }
    }

    const AromaAPI = {
        config: CONFIG,
        getCurrentUser,
        setCurrentUser,
        logout,

        getCategories() {
            return apiFetch('/categories?isActive=true');
        },

        getProducts(params = {}) {
            const query = new URLSearchParams();
            Object.entries(params).forEach(([key, value]) => {
                if (value !== undefined && value !== null && value !== '') {
                    query.set(key, String(value));
                }
            });
            const qs = query.toString() ? `?${query.toString()}` : '';
            return apiFetch(`/products${qs}`);
        },

        getProductBySlug(slug) {
            return apiFetch(`/products/${encodeURIComponent(slug)}`);
        },

        getProductReviews(productId) {
            return apiFetch(`/products/${encodeURIComponent(productId)}/reviews`);
        },

        getActiveVipCoupon() {
            return apiFetch('/coupons/vip');
        },

        validateCoupon(code) {
            const normalized = String(code || '').trim().toUpperCase();
            return apiFetch(`/coupons/${encodeURIComponent(normalized)}`);
        },

        createOrder(orderPayload, paymentPayload) {
            return apiFetch('/orders', {
                method: 'POST',
                body: { order: orderPayload, payment: paymentPayload }
            });
        },

        getOrderByNumber(orderNumber) {
            return apiFetch(`/orders/${encodeURIComponent(orderNumber)}`);
        },

        async login(email, password) {
            const res = await apiFetch('/auth/login', {
                method: 'POST',
                body: { email, password }
            });
            if (res.data) setCurrentUser(res.data);
            return res;
        },

        async registerCustomer(payload) {
            const res = await apiFetch('/auth/register', {
                method: 'POST',
                body: payload
            });
            if (res.data) setCurrentUser(res.data);
            return res;
        },

        async registerB2B(payload) {
            const res = await apiFetch('/b2b/register', {
                method: 'POST',
                body: payload
            });
            if (res.data) setCurrentUser(res.data);
            return res;
        },

        async updateProfile(patch) {
            const res = await apiFetch('/users/me', { method: 'PATCH', body: patch });
            if (res.data) setCurrentUser(res.data);
            return res;
        },

        async saveAddress(address) {
            const res = await apiFetch('/users/me/addresses', { method: 'POST', body: address });
            if (res.data) setCurrentUser(res.data);
            return res;
        },

        async deleteAddress(addressId) {
            const res = await apiFetch(`/users/me/addresses/${encodeURIComponent(addressId)}`, {
                method: 'DELETE'
            });
            if (res.data) setCurrentUser(res.data);
            return res;
        },

        getNotifications() {
            return apiFetch('/notifications');
        },

        markNotificationRead(notifId) {
            return apiFetch(`/notifications/${encodeURIComponent(notifId)}/read`, { method: 'PATCH' });
        },

        getMyOrders() {
            return apiFetch('/orders/me');
        },

        cancelOrder(orderNumber, reason) {
            return apiFetch(`/orders/${encodeURIComponent(orderNumber)}/cancel`, {
                method: 'PATCH',
                body: { reason }
            });
        },

        getMyReturns() {
            return apiFetch('/returns/me');
        },

        createReturnRequest(payload) {
            return apiFetch('/returns', { method: 'POST', body: payload });
        },

        getCourses() {
            return apiFetch('/courses?isActive=true');
        },

        getMyBookings() {
            return apiFetch('/bookings/me');
        },

        createBooking(payload) {
            return apiFetch('/bookings', { method: 'POST', body: payload });
        },

        async askAgent(question) {
            const res = await apiFetch('/chat', {
                method: 'POST',
                body: { message: question }
            });
            if (res.data?.answer) {
                return { source: 'api', answer: res.data.answer, sources: res.data.sources || [] };
            }
            return {
                source: 'offline',
                answer: 'O servidor da API está offline no momento. Rode "npm start" para ativar o assistente conectado à base de conhecimento.'
            };
        }
    };

    window.AromaAPI = AromaAPI;
})();
