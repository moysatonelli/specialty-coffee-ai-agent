(() => {
    const { renderSharedLayout, renderSourceBanner, formatCents, escapeHtml, showToast } = window.AromaUI;
    renderSharedLayout('devolucoes');

    const rootEl = document.getElementById('returns-root');
    const params = new URLSearchParams(window.location.search);
    const preselectedOrder = params.get('orderNumber') || '';

    const RETURN_STATUS_LABELS = {
        requested: 'Solicitado',
        analyzing: 'Em análise (até 5 dias úteis)',
        approved: 'Aprovado (reembolso em até 10 dias úteis)',
        rejected: 'Recusado',
        completed: 'Concluído'
    };

    const TYPE_LABELS = {
        regret: 'Direito de Arrependimento (7 dias)',
        defect: 'Produto com Defeito'
    };

    const RESOLUTION_LABELS = {
        refund: 'Reembolso',
        exchange: 'Troca'
    };

    const formatDate = (iso) =>
        iso ? new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—';

    let deliveredOrders = [];
    let returnsList = [];

    function render() {
        const user = window.AromaAPI.getCurrentUser();
        if (!user) {
            rootEl.innerHTML = `
                <div class="empty-state">
                    <h3>Faça login para solicitar ou acompanhar devoluções</h3>
                    <p style="margin-bottom: 22px;">Acesse sua conta para abrir uma solicitação vinculada aos seus pedidos entregues.</p>
                    <a href="login.html" class="btn btn-gold">Entrar na Conta</a>
                </div>`;
            return;
        }

        const orderOptions = deliveredOrders
            .map(
                ({ order }) =>
                    `<option value="${escapeHtml(order.orderNumber)}" ${preselectedOrder === order.orderNumber ? 'selected' : ''}>
                        ${escapeHtml(order.orderNumber)} — ${formatCents(order.grandTotalCents)} (Entregue em ${formatDate(order.deliveredAt || order.createdAt)})
                    </option>`
            )
            .join('');

        const returnsHtml = returnsList.length
            ? returnsList
                  .map(
                      (r) => `
                    <article class="order-card">
                        <div class="order-card-header">
                            <div>
                                <h3 style="font-size: 1.35rem;">Protocolo <code>${escapeHtml(r.returnNumber)}</code></h3>
                                <span style="font-size: 0.82rem; color: var(--text-muted);">
                                    Pedido ${escapeHtml(r.orderNumber || '—')} • Aberto em ${formatDate(r.requestedAt)}
                                </span>
                            </div>
                            <span class="status-pill">${escapeHtml(RETURN_STATUS_LABELS[r.status] || r.status)}</span>
                        </div>
                        <p style="font-size: 0.88rem; margin-bottom: 8px;">
                            <strong>${escapeHtml(TYPE_LABELS[r.type] || r.type)}</strong> • Solução: <strong>${escapeHtml(RESOLUTION_LABELS[r.resolution] || r.resolution)}</strong>
                        </p>
                        <p style="font-size: 0.88rem; color: var(--text-muted); margin-bottom: 10px;">Motivo: ${escapeHtml(r.reason)}</p>
                        <p style="font-size: 0.82rem; color: var(--text-muted);">
                            Valor previsto: <strong style="color: var(--accent-gold);">${formatCents(r.refundAmountCents)}</strong> • Frete de devolução: ${r.returnShippingPaidByStore ? 'Por conta da Aroma & Fogo' : 'Cliente'}
                        </p>
                    </article>`
                  )
                  .join('')
            : '<div class="empty-state"><h3>Nenhuma solicitação aberta</h3><p>Quando precisar trocar ou devolver um pedido entregue, abra a solicitação ao lado.</p></div>';

        rootEl.innerHTML = `
            <div class="checkout-layout">
                <div>
                    <h2 style="font-size: 1.7rem; margin-bottom: 18px;">Minhas Solicitações</h2>
                    ${returnsHtml}
                </div>

                <aside class="checkout-section" style="margin-bottom: 0;">
                    <h2 style="margin-bottom: 14px;">Nova Solicitação</h2>
                    ${
                        deliveredOrders.length === 0
                            ? '<p style="color: var(--text-muted); font-size: 0.9rem;">Você ainda não tem pedidos com status <strong>Entregue</strong> elegíveis para troca ou devolução.</p>'
                            : `
                            <form id="return-form" class="form-grid">
                                <div class="filter-group col-12">
                                    <label for="ret-order">Pedido Entregue</label>
                                    <select id="ret-order" name="orderNumber" class="select-field" required>${orderOptions}</select>
                                </div>
                                <div class="filter-group col-12">
                                    <label for="ret-type">Tipo de Solicitação</label>
                                    <select id="ret-type" name="type" class="select-field" required>
                                        <option value="regret">Direito de Arrependimento (até 7 dias corridos)</option>
                                        <option value="defect">Produto com Defeito / Avaria</option>
                                    </select>
                                </div>
                                <div class="filter-group col-12">
                                    <label for="ret-resolution">Solução Desejada</label>
                                    <select id="ret-resolution" name="resolution" class="select-field" required>
                                        <option value="refund">Reembolso (mesma forma de pagamento)</option>
                                        <option value="exchange">Troca por novo produto</option>
                                    </select>
                                </div>
                                <div class="filter-group col-12">
                                    <label for="ret-reason">Descreva o motivo</label>
                                    <textarea id="ret-reason" name="reason" class="textarea-field" rows="3" minlength="5" placeholder="Conte o que aconteceu..." required></textarea>
                                </div>
                                <div class="filter-group col-12">
                                    <label for="ret-photos">URLs de fotos (opcional, recomendado para defeito)</label>
                                    <input id="ret-photos" name="photos" class="input-field" type="text" placeholder="https://...">
                                </div>
                                <div class="col-12">
                                    <button type="submit" class="btn btn-gold btn-full">Enviar Solicitação</button>
                                </div>
                            </form>
                            <p class="pci-note">Análise em até 5 dias úteis e reembolso em até 10 dias úteis após aprovação.</p>
                            `
                    }
                </aside>
            </div>
        `;

        const form = document.getElementById('return-form');
        if (form) {
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                const fd = new FormData(form);
                const orderNum = String(fd.get('orderNumber') || '');
                const selectedEntry = deliveredOrders.find((o) => o.order.orderNumber === orderNum);
                const photosRaw = String(fd.get('photos') || '').trim();

                const res = await window.AromaAPI.createReturnRequest({
                    orderNumber: orderNum,
                    orderId: selectedEntry?.order?._id || null,
                    type: String(fd.get('type') || 'regret'),
                    resolution: String(fd.get('resolution') || 'refund'),
                    reason: String(fd.get('reason') || '').trim(),
                    photoUrls: photosRaw ? photosRaw.split(',').map((s) => s.trim()).filter(Boolean) : [],
                    items: (selectedEntry?.order?.lineItems || []).map((i) => ({
                        sku: i.sku,
                        productName: i.productName,
                        quantity: i.quantity
                    })),
                    refundAmountCents: selectedEntry?.order?.grandTotalCents || 0
                });

                if (res.data) {
                    showToast(`Solicitação ${res.data.returnNumber} registrada!`);
                    await init();
                }
            });
        }
    }

    async function init() {
        const user = window.AromaAPI.getCurrentUser();
        if (user) {
            const [ordersRes, retRes] = await Promise.all([
                window.AromaAPI.getMyOrders(),
                window.AromaAPI.getMyReturns()
            ]);
            renderSourceBanner('returns-source-banner', retRes.source);
            deliveredOrders = (ordersRes.data || []).filter((e) => e.order.status === 'delivered');
            returnsList = retRes.data || [];
        }
        render();
    }

    init();
})();
