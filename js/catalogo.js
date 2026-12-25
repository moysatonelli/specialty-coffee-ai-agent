(() => {
    const {
        renderSharedLayout,
        renderProductCard,
        bindQuickAddButtons,
        renderSourceBanner,
        escapeHtml
    } = window.AromaUI;

    renderSharedLayout('catalogo');

    const chipsEl = document.getElementById('category-chips');
    const searchInput = document.getElementById('filter-search');
    const typeSelect = document.getElementById('filter-type');
    const grindSelect = document.getElementById('filter-grind');
    const sortSelect = document.getElementById('filter-sort');
    const clearBtn = document.getElementById('clear-filters-btn');
    const countEl = document.getElementById('catalog-count');
    const gridEl = document.getElementById('catalog-grid');

    const urlParams = new URLSearchParams(window.location.search);
    const state = {
        category: urlParams.get('categoria') || '',
        search: '',
        productType: '',
        grindType: '',
        sort: 'featured'
    };

    let categories = [];

    function renderCategoryChips() {
        const allActive = state.category === '' ? 'active' : '';
        const chipsHtml = [
            `<button type="button" class="chip-btn ${allActive}" data-category="">Todas</button>`,
            ...categories.map(
                (cat) => `
                <button type="button" class="chip-btn ${state.category === cat.slug ? 'active' : ''}"
                    data-category="${escapeHtml(cat.slug)}">${escapeHtml(cat.name)}</button>`
            )
        ];
        chipsEl.innerHTML = chipsHtml.join('');
    }

    function sortProducts(items) {
        const minPrice = (p) => {
            const active = (p.variants || []).filter((v) => v.isActive);
            return active.length ? Math.min(...active.map((v) => v.priceCents)) : 0;
        };

        const copy = [...items];
        if (state.sort === 'price_asc') copy.sort((a, b) => minPrice(a) - minPrice(b));
        else if (state.sort === 'price_desc') copy.sort((a, b) => minPrice(b) - minPrice(a));
        else if (state.sort === 'name_asc') copy.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
        else copy.sort((a, b) => Number(b.featured) - Number(a.featured));
        return copy;
    }

    async function loadCatalog() {
        const res = await window.AromaAPI.getProducts({
            category: state.category,
            productType: state.productType,
            grindType: state.grindType,
            search: state.search
        });

        renderSourceBanner('catalog-source-banner', res.source);

        const products = sortProducts(res.data || []);
        countEl.textContent = `${products.length} produto(s) encontrado(s)`;

        if (products.length === 0) {
            gridEl.innerHTML = `
                <div class="empty-state">
                    <h3>Nenhum produto encontrado</h3>
                    <p>Tente ajustar os filtros ou limpar a busca.</p>
                </div>`;
            return;
        }

        gridEl.innerHTML = products.map(renderProductCard).join('');
    }

    chipsEl.addEventListener('click', (e) => {
        const btn = e.target.closest('.chip-btn');
        if (!btn) return;
        state.category = btn.dataset.category || '';
        renderCategoryChips();
        loadCatalog();
    });

    searchInput.addEventListener('input', (e) => {
        state.search = e.target.value.trim();
        loadCatalog();
    });

    typeSelect.addEventListener('change', (e) => {
        state.productType = e.target.value;
        loadCatalog();
    });

    grindSelect.addEventListener('change', (e) => {
        state.grindType = e.target.value;
        loadCatalog();
    });

    sortSelect.addEventListener('change', (e) => {
        state.sort = e.target.value;
        loadCatalog();
    });

    clearBtn.addEventListener('click', () => {
        state.category = '';
        state.search = '';
        state.productType = '';
        state.grindType = '';
        state.sort = 'featured';
        searchInput.value = '';
        typeSelect.value = '';
        grindSelect.value = '';
        sortSelect.value = 'featured';
        renderCategoryChips();
        loadCatalog();
    });

    bindQuickAddButtons(gridEl);

    async function init() {
        const catRes = await window.AromaAPI.getCategories();
        categories = catRes.data || [];
        renderCategoryChips();
        await loadCatalog();
    }

    init();
})();
