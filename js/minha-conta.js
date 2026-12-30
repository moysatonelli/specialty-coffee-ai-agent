(() => {
    const { renderSharedLayout, escapeHtml, showToast } = window.AromaUI;
    renderSharedLayout('conta');

    const rootEl = document.getElementById('account-root');
    const state = {
        activeTab: 'perfil',
        user: null,
        notifications: [],
        bookings: []
    };

    const formatDate = (iso) =>
        iso ? new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—';

    function renderProfileTab() {
        const u = state.user;
        const pref = u.preferences || {};
        const ncfg = u.notificationsConfig || {};

        return `
            <div class="checkout-section" style="margin-bottom: 0;">
                <h2 style="margin-bottom: 20px;">Dados Pessoais &amp; Preferências</h2>
                <form id="profile-form" class="form-grid">
                    <div class="filter-group col-6">
                        <label for="prof-name">Nome Completo</label>
                        <input id="prof-name" name="name" class="input-field" value="${escapeHtml(u.name)}" required>
                    </div>
                    <div class="filter-group col-6">
                        <label for="prof-email">E-mail</label>
                        <input id="prof-email" class="input-field" value="${escapeHtml(u.email)}" disabled>
                    </div>
                    <div class="filter-group col-6">
                        <label for="prof-doc">${u.personType === 'pj' ? 'CNPJ' : 'CPF'} (NF-e)</label>
                        <input id="prof-doc" class="input-field" value="${escapeHtml(u.document)}" disabled>
                    </div>
                    <div class="filter-group col-6">
                        <label for="prof-phone">Telefone / WhatsApp</label>
                        <input id="prof-phone" name="phone" class="input-field" value="${escapeHtml(u.phone || '')}">
                    </div>
                    <div class="filter-group col-4">
                        <label for="prof-grind">Moagem Preferida</label>
                        <select id="prof-grind" name="preferredGrind" class="select-field">
                            <option value="beans" ${pref.preferredGrind === 'beans' ? 'selected' : ''}>Em Grãos</option>
                            <option value="filter" ${pref.preferredGrind === 'filter' ? 'selected' : ''}>Moído (Coado)</option>
                            <option value="espresso" ${pref.preferredGrind === 'espresso' ? 'selected' : ''}>Moído (Espresso)</option>
                            <option value="french_press" ${pref.preferredGrind === 'french_press' ? 'selected' : ''}>Moído (Prensa Francesa)</option>
                        </select>
                    </div>
                    <div class="filter-group col-4">
                        <label for="prof-lang">Idioma</label>
                        <select id="prof-lang" name="language" class="select-field">
                            <option value="pt-BR" ${pref.language === 'pt-BR' ? 'selected' : ''}>Português (BR)</option>
                            <option value="en-US" ${pref.language === 'en-US' ? 'selected' : ''}>English (US)</option>
                        </select>
                    </div>
                    <div class="filter-group col-4">
                        <label for="prof-curr">Moeda</label>
                        <select id="prof-curr" name="currency" class="select-field">
                            <option value="BRL" ${pref.currency === 'BRL' ? 'selected' : ''}>BRL (R$)</option>
                            <option value="USD" ${pref.currency === 'USD' ? 'selected' : ''}>USD ($)</option>
                        </select>
                    </div>
                    <div class="col-12" style="display: flex; flex-direction: column; gap: 8px; margin-top: 6px;">
                        <label class="checkbox-row">
                            <input type="checkbox" name="emailEnabled" ${ncfg.emailEnabled ? 'checked' : ''}>
                            Notificações por e-mail habilitadas
                        </label>
                        <label class="checkbox-row">
                            <input type="checkbox" name="orderUpdates" ${ncfg.orderUpdates ? 'checked' : ''}>
                            Receber atualizações de pedidos e rastreamento
                        </label>
                        <label class="checkbox-row">
                            <input type="checkbox" name="marketingEmails" ${ncfg.marketingEmails ? 'checked' : ''}>
                            Receber promoções e lançamentos de microlotes
                        </label>
                    </div>
                    <div class="col-12" style="margin-top: 10px;">
                        <button type="submit" class="btn btn-gold">Salvar Alterações</button>
                    </div>
                </form>
            </div>`;
    }

    function renderAddressesTab() {
        const list = state.user.addresses || [];
        const cardsHtml = list.length
            ? list
                  .map(
                      (a) => `
                    <article class="address-card ${a.isDefault ? 'address-card--default' : ''}">
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <strong>${escapeHtml(a.label)}</strong>
                            ${a.isDefault ? '<span class="tag-pill">Padrão</span>' : ''}
                        </div>
                        <span style="font-size: 0.86rem; color: var(--text-muted);">${escapeHtml(a.recipientName)}</span>
                        <span style="font-size: 0.84rem; color: var(--text-muted);">
                            ${escapeHtml(a.street)}, ${escapeHtml(a.number)}${a.complement ? ` — ${escapeHtml(a.complement)}` : ''}<br>
                            ${escapeHtml(a.neighborhood)} • ${escapeHtml(a.city)}/${escapeHtml(a.state)} • CEP ${escapeHtml(a.zipCode)}
                        </span>
                        <div style="margin-top: 10px;">
                            <button type="button" class="cart-remove js-del-addr" data-id="${escapeHtml(a._id)}">Remover</button>
                        </div>
                    </article>`
                  )
                  .join('')
            : '<p style="color: var(--text-muted); margin-bottom: 18px;">Nenhum endereço cadastrado ainda.</p>';

        return `
            <div class="checkout-section" style="margin-bottom: 0;">
                <h2 style="margin-bottom: 18px;">Meus Endereços</h2>
                <div class="address-grid">${cardsHtml}</div>

                <h3 style="font-size: 1.3rem; margin-bottom: 14px; color: var(--accent-gold);">Adicionar Novo Endereço</h3>
                <form id="address-form" class="form-grid">
                    <div class="filter-group col-4">
                        <label>Identificação</label>
                        <input name="label" class="input-field" placeholder="Casa, Trabalho..." required>
                    </div>
                    <div class="filter-group col-8">
                        <label>Destinatário</label>
                        <input name="recipientName" class="input-field" value="${escapeHtml(state.user.name)}" required>
                    </div>
                    <div class="filter-group col-4">
                        <label>CEP</label>
                        <input name="zipCode" class="input-field" placeholder="90000-000" pattern="^\\d{5}-?\\d{3}$" required>
                    </div>
                    <div class="filter-group col-6">
                        <label>Rua / Avenida</label>
                        <input name="street" class="input-field" required>
                    </div>
                    <div class="filter-group col-2">
                        <label>Número</label>
                        <input name="number" class="input-field" required>
                    </div>
                    <div class="filter-group col-4">
                        <label>Complemento</label>
                        <input name="complement" class="input-field">
                    </div>
                    <div class="filter-group col-4">
                        <label>Bairro</label>
                        <input name="neighborhood" class="input-field" required>
                    </div>
                    <div class="filter-group col-3">
                        <label>Cidade</label>
                        <input name="city" class="input-field" required>
                    </div>
                    <div class="filter-group col-1">
                        <label>UF</label>
                        <input name="state" class="input-field" maxlength="2" placeholder="RS" required>
                    </div>
                    <div class="col-12">
                        <label class="checkbox-row">
                            <input type="checkbox" name="isDefault" checked>
                            Definir como endereço padrão
                        </label>
                    </div>
                    <div class="col-12">
                        <button type="submit" class="btn btn-gold">Adicionar Endereço</button>
                    </div>
                </form>
            </div>`;
    }

    function renderNotificationsTab() {
        const list = state.notifications || [];
        const html = list.length
            ? list
                  .map(
                      (n) => `
                    <article class="notif-item ${n.read ? '' : 'notif-item--unread'}">
                        <div>
                            <span class="tag-pill" style="margin-bottom: 6px; display: inline-block;">${escapeHtml(n.type)}</span>
                            <strong style="display: block; margin-bottom: 4px;">${escapeHtml(n.title)}</strong>
                            <p style="font-size: 0.88rem; color: var(--text-muted);">${escapeHtml(n.body)}</p>
                            <small style="color: var(--text-muted);">${formatDate(n.createdAt)}</small>
                        </div>
                        ${
                            n.read
                                ? '<span style="font-size: 0.78rem; color: var(--text-muted);">Lida</span>'
                                : `<button type="button" class="chip-btn js-read-notif" data-id="${escapeHtml(n._id)}">Marcar lida</button>`
                        }
                    </article>`
                  )
                  .join('')
            : '<div class="empty-state"><h3>Sem notificações</h3><p>Você será avisado sobre pedidos, retiradas e aprovações aqui.</p></div>';

        return `
            <div class="checkout-section" style="margin-bottom: 0;">
                <h2 style="margin-bottom: 18px;">Central de Notificações</h2>
                ${html}
            </div>`;
    }

    function renderBookingsTab() {
        const list = state.bookings || [];
        const html = list.length
            ? list
                  .map(
                      (b) => `
                    <article class="notif-item">
                        <div>
                            <span class="tag-pill" style="margin-bottom: 6px; display: inline-block;">
                                ${b.type === 'roastery_visit' ? 'Visita à Torrefação' : 'Curso Barista'}
                            </span>
                            <strong style="display: block;">${escapeHtml(b.title || 'Agendamento Aroma & Fogo')}</strong>
                            <p style="font-size: 0.86rem; color: var(--text-muted);">
                                Data: ${formatDate(b.scheduledDate)} • Participantes: ${b.participantsCount}
                            </p>
                            ${b.notes ? `<p style="font-size: 0.82rem; color: var(--text-muted); margin-top: 4px;">${escapeHtml(b.notes)}</p>` : ''}
                        </div>
                        <span class="status-pill status-pill--success">${escapeHtml(b.status)}</span>
                    </article>`
                  )
                  .join('')
            : '<div class="empty-state"><h3>Nenhum agendamento</h3><p>Agende uma visita guiada à torrefação ou inscreva-se em um curso de barista.</p></div>';

        return `
            <div class="checkout-section" style="margin-bottom: 0;">
                <h2 style="margin-bottom: 18px;">Meus Agendamentos (Visitas &amp; Cursos)</h2>
                ${html}
            </div>`;
    }

    function render() {
        if (!state.user) {
            rootEl.innerHTML = `
                <div class="empty-state">
                    <h3>Faça login para acessar sua conta</h3>
                    <p style="margin-bottom: 22px;">Entre com sua conta ou cadastre-se gratuitamente para acompanhar pedidos e endereços.</p>
                    <a href="login.html" class="btn btn-gold">Entrar ou Criar Conta</a>
                </div>`;
            return;
        }

        const unreadCount = state.notifications.filter((n) => !n.read).length;
        let content = '';
        if (state.activeTab === 'perfil') content = renderProfileTab();
        else if (state.activeTab === 'enderecos') content = renderAddressesTab();
        else if (state.activeTab === 'notificacoes') content = renderNotificationsTab();
        else if (state.activeTab === 'agendamentos') content = renderBookingsTab();

        rootEl.innerHTML = `
            <div class="account-layout">
                <nav class="account-nav" aria-label="Menu da conta">
                    <button type="button" class="${state.activeTab === 'perfil' ? 'active' : ''}" data-tab="perfil">Dados &amp; Preferências</button>
                    <button type="button" class="${state.activeTab === 'enderecos' ? 'active' : ''}" data-tab="enderecos">Meus Endereços</button>
                    <button type="button" class="${state.activeTab === 'notificacoes' ? 'active' : ''}" data-tab="notificacoes">
                        <span>Notificações</span>
                        ${unreadCount > 0 ? `<span class="tag-pill">${unreadCount}</span>` : ''}
                    </button>
                    <button type="button" class="${state.activeTab === 'agendamentos' ? 'active' : ''}" data-tab="agendamentos">Agendamentos</button>
                    <a href="meus-pedidos.html">Meus Pedidos →</a>
                    <a href="trocas-devolucoes.html">Trocas e Devoluções →</a>
                    <button type="button" id="logout-btn" style="color: #fca5a5;">Sair da Conta</button>
                </nav>
                <div>${content}</div>
            </div>
        `;

        bindEvents();
    }

    function bindEvents() {
        rootEl.querySelectorAll('.account-nav button[data-tab]').forEach((btn) => {
            btn.addEventListener('click', () => {
                state.activeTab = btn.dataset.tab;
                render();
            });
        });

        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => {
                window.AromaAPI.logout();
                showToast('Você saiu da conta.');
                window.location.href = 'login.html';
            });
        }

        const profForm = document.getElementById('profile-form');
        if (profForm) {
            profForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const fd = new FormData(profForm);
                const res = await window.AromaAPI.updateProfile({
                    name: String(fd.get('name') || '').trim(),
                    phone: String(fd.get('phone') || '').trim() || null,
                    preferences: {
                        preferredGrind: String(fd.get('preferredGrind') || 'beans'),
                        language: String(fd.get('language') || 'pt-BR'),
                        currency: String(fd.get('currency') || 'BRL')
                    },
                    notificationsConfig: {
                        emailEnabled: Boolean(profForm.querySelector('input[name="emailEnabled"]').checked),
                        orderUpdates: Boolean(profForm.querySelector('input[name="orderUpdates"]').checked),
                        marketingEmails: Boolean(profForm.querySelector('input[name="marketingEmails"]').checked)
                    }
                });
                if (res.data) {
                    state.user = res.data;
                    renderSharedLayout('conta');
                    showToast('Perfil atualizado com sucesso!');
                    render();
                }
            });
        }

        const addrForm = document.getElementById('address-form');
        if (addrForm) {
            addrForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const fd = new FormData(addrForm);
                const res = await window.AromaAPI.saveAddress({
                    label: String(fd.get('label') || '').trim(),
                    recipientName: String(fd.get('recipientName') || '').trim(),
                    zipCode: String(fd.get('zipCode') || '').trim(),
                    street: String(fd.get('street') || '').trim(),
                    number: String(fd.get('number') || '').trim(),
                    complement: String(fd.get('complement') || '').trim() || null,
                    neighborhood: String(fd.get('neighborhood') || '').trim(),
                    city: String(fd.get('city') || '').trim(),
                    state: String(fd.get('state') || '').trim().toUpperCase(),
                    isDefault: Boolean(addrForm.querySelector('input[name="isDefault"]').checked)
                });
                if (res.data) {
                    state.user = res.data;
                    showToast('Endereço adicionado!');
                    render();
                }
            });
        }

        rootEl.querySelectorAll('.js-del-addr').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const res = await window.AromaAPI.deleteAddress(btn.dataset.id);
                if (res.data) {
                    state.user = res.data;
                    showToast('Endereço removido.');
                    render();
                }
            });
        });

        rootEl.querySelectorAll('.js-read-notif').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const res = await window.AromaAPI.markNotificationRead(btn.dataset.id);
                if (res.data) {
                    state.notifications = res.data;
                    render();
                }
            });
        });
    }

    async function init() {
        state.user = window.AromaAPI.getCurrentUser();
        if (state.user) {
            const [notifRes, bookRes] = await Promise.all([
                window.AromaAPI.getNotifications(),
                window.AromaAPI.getMyBookings()
            ]);
            state.notifications = notifRes.data || [];
            state.bookings = bookRes.data || [];
        }
        render();
    }

    init();
})();
