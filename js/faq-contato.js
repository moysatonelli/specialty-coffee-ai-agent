(() => {
    const { renderSharedLayout, escapeHtml } = window.AromaUI;
    renderSharedLayout('faq');

    const FAQ_ITEMS = [
        {
            category: 'Pedidos e Compras',
            q: 'Posso alterar ou cancelar meu pedido?',
            a: 'Antes do envio: cancele em Meus Pedidos ou contate imediatamente aroma&fogo@sac.com / (00) 0000-0000. Após o envio: não é possível cancelar, mas você pode usar o direito de arrependimento (7 dias após receber).'
        },
        {
            category: 'Pedidos e Compras',
            q: 'Vocês emitem nota fiscal (NF-e)?',
            a: 'Sim! Emitimos NF-e para todos os pedidos (Pessoa Física e Jurídica), enviada por e-mail e disponível em Meus Pedidos após a confirmação do pagamento.'
        },
        {
            category: 'Pagamento',
            q: 'Quais formas de pagamento vocês aceitam?',
            a: 'Pix (confirmação imediata), Boleto Bancário (1–2 dias úteis) e Cartão de Crédito em até 6x sem juros (Visa, Mastercard, Elo, American Express) com ambiente certificado PCI-DSS.'
        },
        {
            category: 'Entrega e Frete',
            q: 'Qual o prazo de entrega e quando tenho frete grátis?',
            a: 'Prazos após pagamento: Sul (5–7 dias úteis), Sudeste (7–10), Centro-Oeste (10–14), Nordeste (12–18) e Norte (15–25). Compras acima de R$ 299,00 para Sul e Sudeste ganham frete grátis via PAC (até 5kg).'
        },
        {
            category: 'Entrega e Frete',
            q: 'Posso retirar na loja física em Porto Alegre?',
            a: 'Sim, gratuitamente! Avenida teste 170, Bairro Exemplo, Porto Alegre - RS (Seg a Sex, 9h às 18h). Pronto em 1–2 dias úteis após confirmação do pagamento — leve documento com foto e número do pedido.'
        },
        {
            category: 'Trocas e Devoluções',
            q: 'Como funciona troca, devolução e prazo de reembolso?',
            a: 'Você tem 7 dias corridos após o recebimento para desistir da compra (embalagem original, reembolso total incluindo frete). Para produto com defeito, o frete de devolução é por nossa conta. Análise em até 5 dias úteis e reembolso em até 10 dias úteis.'
        },
        {
            category: 'Produtos e Café',
            q: 'Os cafés são frescos? Quais certificações vocês têm?',
            a: 'Torramos artesanalmente sob demanda com validade de 12 meses fechado (consumir em até 30 dias em grãos ou 15 dias moído após abrir). Temos certificações SCA, BPF, Q-Graders e rastreabilidade completa.'
        },
        {
            category: 'Portal Corporativo (B2B)',
            q: 'Quem pode se cadastrar no Portal B2B?',
            a: 'Exclusivo para CNPJ (cafeterias, restaurantes, hotéis, empresas e lojas de varejo). O cadastro passa por análise comercial em até 2 dias úteis e libera tabela diferenciada e blends personalizados.'
        },
        {
            category: 'Geral',
            q: 'Vocês oferecem visitas à torrefação e cursos de barista?',
            a: 'Sim! Agende visitas guiadas na página Visita à Torrefação e confira turmas de barista, extração e sensorial na página Cursos.'
        }
    ];

    const chipsEl = document.getElementById('faq-chips');
    const listEl = document.getElementById('faq-list');
    const openRagBtn = document.getElementById('open-rag-btn');

    const categories = ['Todas', ...new Set(FAQ_ITEMS.map((i) => i.category))];
    let activeCategory = 'Todas';

    function render() {
        chipsEl.innerHTML = categories
            .map(
                (cat) =>
                    `<button type="button" class="chip-btn ${activeCategory === cat ? 'active' : ''}" data-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`
            )
            .join('');

        const filtered = activeCategory === 'Todas' ? FAQ_ITEMS : FAQ_ITEMS.filter((i) => i.category === activeCategory);
        listEl.innerHTML = filtered
            .map(
                (item) => `
                <details class="faq-item">
                    <summary>${escapeHtml(item.q)}</summary>
                    <div class="faq-answer">
                        <span class="tag-pill" style="margin-bottom: 8px; display: inline-block;">${escapeHtml(item.category)}</span>
                        <p>${escapeHtml(item.a)}</p>
                    </div>
                </details>`
            )
            .join('');
    }

    chipsEl.addEventListener('click', (e) => {
        const btn = e.target.closest('.chip-btn');
        if (!btn) return;
        activeCategory = btn.dataset.cat || 'Todas';
        render();
    });

    if (openRagBtn) {
        openRagBtn.addEventListener('click', () => {
            const fab = document.getElementById('rag-fab');
            if (fab) fab.click();
        });
    }

    render();
})();
