(() => {
    const { renderSharedLayout, renderSourceBanner, formatCents, escapeHtml, addToCart, showToast } = window.AromaUI;
    renderSharedLayout('b2b');

    const rootEl = document.getElementById('b2b-root');

    async function init() {
        const user = window.AromaAPI.getCurrentUser();

        if (!user || user.role !== 'b2b' || !user.b2bProfile) {
            rootEl.innerHTML = `
                <div class="empty-state">
                    <h3>Área exclusiva para clientes CNPJ (B2B)</h3>
                    <p style="max-width: 580px; margin: 0 auto 24px;">
                        O Portal Corporativo é exclusivo para empresas, cafeterias, restaurantes, hotéis e lojas de varejo. Pessoas físicas devem comprar pelo catálogo normal.
                    </p>
                    <div style="display: flex; flex-wrap: wrap; gap: 12px; justify-content: center;">
                        <a href="b2b-cadastro.html" class="btn btn-gold">Quero me Cadastrar (CNPJ)</a>
                        <a href="login.html" class="btn btn-outline">Já tenho conta B2B</a>
                        <button type="button" class="chip-btn" id="demo-b2b-btn">Testar com conta B2B aprovada (seed)</button>
                    </div>
                </div>`;

            const demoBtn = document.getElementById('demo-b2b-btn');
            if (demoBtn) {
                demoBtn.addEventListener('click', async () => {
                    await window.AromaAPI.login('compras@cafeteriasul.com.br', '123456');
                    renderSharedLayout('b2b');
                    showToast('Logado como Cafeteria Sul (B2B aprovado)!');
                    init();
                });
            }
            return;
        }

        const profile = user.b2bProfile;
        if (profile.approvalStatus === 'pending') {
            rootEl.innerHTML = `
                <div class="empty-state">
                    <span class="status-pill" style="margin-bottom: 14px;">Em Análise Comercial</span>
                    <h3>Cadastro de ${escapeHtml(profile.companyName)} recebido!</h3>
                    <p style="max-width: 560px; margin: 8px auto 0;">
                        Nossa equipe comercial está analisando a documentação do CNPJ <code>${escapeHtml(profile.cnpj)}</code>. O prazo de aprovação é de até <strong>2 dias úteis</strong>.
                    </p>
                </div>`;
            return;
        }

        if (profile.approvalStatus === 'rejected') {
            rootEl.innerHTML = `
                <div class="empty-state">
                    <span class="status-pill status-pill--danger" style="margin-bottom: 14px;">Cadastro não aprovado</span>
                    <h3>Entre em contato com nossa equipe comercial</h3>
                    <p>Envie um e-mail para <code>aroma&amp;fogo@sac.com</code> informando seu CNPJ para revisão.</p>
                </div>`;
            return;
        }

        const prodRes = await window.AromaAPI.getProducts();
        renderSourceBanner('b2b-source-banner', prodRes.source);
        const products = prodRes.data || [];

        const rowsHtml = products
            .flatMap((p) =>
                (p.variants || [])
                    .filter((v) => v.isActive && v.b2bPriceCents != null)
                    .map(
                        (v) => `
                        <tr>
                            <td>
                                <strong>${escapeHtml(p.name)}</strong><br>
                                <small style="color: var(--text-muted);">${escapeHtml(v.label)} • SKU <code>${escapeHtml(v.sku)}</code></small>
                                ${p.b2bCustomizable ? '<br><span class="tag-pill" style="margin-top: 4px; display: inline-block;">Blend/Embalagem customizável</span>' : ''}
                            </td>
                            <td style="text-decoration: line-through; color: var(--text-muted);">${formatCents(v.priceCents)}</td>
                            <td style="color: var(--accent-gold); font-weight: 700;">${formatCents(v.b2bPriceCents)}</td>
                            <td>${v.b2bMinQuantity || 1} un.</td>
                            <td>
                                <button type="button" class="btn btn-outline btn-sm js-b2b-add"
                                    data-product-id="${escapeHtml(p._id)}"
                                    data-variant-id="${escapeHtml(v._id)}"
                                    data-sku="${escapeHtml(v.sku)}"
                                    data-product-name="${escapeHtml(p.name)}"
                                    data-variant-label="${escapeHtml(v.label)} (B2B)"
                                    data-price-cents="${v.b2bPriceCents}"
                                    data-qty="${v.b2bMinQuantity || 1}">
                                    + Adicionar (${v.b2bMinQuantity || 1} un.)
                                </button>
                            </td>
                        </tr>`
                    )
            )
            .join('');

        rootEl.innerHTML = `
            <div class="confirm-grid" style="margin-bottom: 28px;">
                <div class="info-panel" style="margin-top: 0;">
                    <h3>Empresa Aprovada</h3>
                    <p><strong>${escapeHtml(profile.tradeName || profile.companyName)}</strong></p>
                    <p style="font-size: 0.85rem; color: var(--text-muted);">CNPJ: <code>${escapeHtml(profile.cnpj)}</code> • Segmento: ${escapeHtml(profile.segment)}</p>
                </div>
                <div class="info-panel" style="margin-top: 0;">
                    <h3>Condições Comerciais</h3>
                    <p>Desconto tabela B2B: <strong style="color: var(--accent-gold);">${profile.discountPercent}%</strong></p>
                    <p style="font-size: 0.86rem; color: var(--text-muted);">
                        Pedido mínimo: <strong>${formatCents(profile.minOrderCents)}</strong> • Pagamento: <strong>${escapeHtml(profile.paymentTerms || 'Sob consulta')}</strong>
                    </p>
                </div>
            </div>

            <h2 style="font-size: 1.8rem; margin-bottom: 16px;">Tabela Atacado (B2B)</h2>
            <div class="b2b-table-wrap">
                <table class="b2b-table">
                    <thead>
                        <tr>
                            <th>Produto / Variação</th>
                            <th>Preço Varejo</th>
                            <th>Preço B2B</th>
                            <th>Qtd. Mínima</th>
                            <th>Ação</th>
                        </tr>
                    </thead>
                    <tbody>${rowsHtml}</tbody>
                </table>
            </div>
        `;

        rootEl.querySelectorAll('.js-b2b-add').forEach((btn) => {
            btn.addEventListener('click', () => {
                addToCart({
                    productId: btn.dataset.productId,
                    variantId: btn.dataset.variantId,
                    sku: btn.dataset.sku,
                    productName: btn.dataset.productName,
                    variantLabel: btn.dataset.variantLabel,
                    priceCents: Number(btn.dataset.priceCents),
                    quantity: Number(btn.dataset.qty)
                });
            });
        });
    }

    init();
})();
