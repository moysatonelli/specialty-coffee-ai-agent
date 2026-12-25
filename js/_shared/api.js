/**
 * Camada de acesso a dados (API -> MongoDB).
 *
 * Quando o backend (ex: http://localhost:3000/api) estiver ativo,
 * 100% dos dados vêm diretamente das coleções do MongoDB.
 *
 * Enquanto o backend ainda não existir, `USE_SEED_FALLBACK` permite visualizar
 * o layout usando exatamente o espelho do `scripts/seed.js`.
 * Para forçar consumo exclusivo da API, altere `USE_SEED_FALLBACK` para `false`.
 */
(() => {
    const CONFIG = {
        API_BASE_URL: window.AROMA_API_URL || 'http://localhost:3000/api',
        USE_SEED_FALLBACK: true
    };

    // Espelho fiel dos documentos inseridos por scripts/seed.js (apenas para preview offline)
    const SEED_MIRROR = {
        categories: [
            {
                _id: '658d10f8d10f8d10f8d10f21',
                name: 'Cafés Especiais',
                slug: 'cafes-especiais',
                description: 'Grãos selecionados direto da fazenda, torrados artesanalmente sob demanda.',
                isActive: true
            },
            {
                _id: '658d10f8d10f8d10f8d10f22',
                name: 'Acessórios e Moedores',
                slug: 'acessorios-e-moedores',
                description: 'Moedores de precisão e equipamentos para o barista caseiro.',
                isActive: true
            }
        ],
        products: [
            {
                _id: '658d10f8d10f8d10f8d10f31',
                name: 'Café Mamão Amarelo',
                slug: 'cafe-mamao-amarelo',
                brand: 'Aroma & Fogo',
                productType: 'coffee',
                category: {
                    _id: '658d10f8d10f8d10f8d10f21',
                    name: 'Cafés Especiais',
                    slug: 'cafes-especiais'
                },
                attributes: [
                    { key: 'origem', value: 'Sul de Minas' },
                    { key: 'torra', value: 'Média' },
                    { key: 'notas', value: 'Chocolate belga, caramelo e frutas vermelhas' },
                    { key: 'processo', value: 'Natural' }
                ],
                certifications: ['SCA', 'BPF', 'Q-Grader', 'Rastreabilidade Completa'],
                roastInfo: {
                    roastedToOrder: true,
                    shelfLifeMonths: 12,
                    openConsumptionDaysBeans: 30,
                    openConsumptionDaysGround: 15
                },
                variants: [
                    {
                        _id: '658d10f8d10f8d10f8d10f41',
                        sku: 'AF-MAMAO-250-GRAO',
                        label: '250g - Em Grãos',
                        weightGrams: 250,
                        grindType: 'beans',
                        priceCents: 2490,
                        b2bPriceCents: 1990,
                        b2bMinQuantity: 10,
                        inventory: { quantity: 120, reserved: 2, stockStatus: 'in_stock' },
                        isActive: true
                    },
                    {
                        _id: '658d10f8d10f8d10f8d10f42',
                        sku: 'AF-MAMAO-250-COADO',
                        label: '250g - Moído (Coado)',
                        weightGrams: 250,
                        grindType: 'filter',
                        priceCents: 2490,
                        b2bPriceCents: 1990,
                        b2bMinQuantity: 10,
                        inventory: { quantity: 80, reserved: 0, stockStatus: 'in_stock' },
                        isActive: true
                    }
                ],
                media: [
                    {
                        url: '/assets/images/cafe/Café Mamão Amarelo.png',
                        thumbnailUrl: '/assets/images/cafe/Café Mamão Amarelo.png',
                        altText: 'Café Mamão Amarelo - notas de chocolate e frutas vermelhas',
                        type: 'main',
                        order: 0
                    }
                ],
                descriptions: {
                    pt_BR: 'Notas de chocolate belga, caramelo e frutas vermelhas. Torrado artesanalmente sob demanda.'
                },
                ratingSummary: {
                    average: 4.9,
                    reviewCount: 1,
                    distribution: { '5': 1, '4': 0, '3': 0, '2': 0, '1': 0 }
                },
                b2bCustomizable: true,
                subscriptionEligible: true,
                isActive: true,
                featured: true
            },
            {
                _id: '658d10f8d10f8d10f8d10f32',
                name: 'Café Córrego da Figueira',
                slug: 'cafe-corrego-da-figueira',
                brand: 'Aroma & Fogo',
                productType: 'coffee',
                category: {
                    _id: '658d10f8d10f8d10f8d10f21',
                    name: 'Cafés Especiais',
                    slug: 'cafes-especiais'
                },
                attributes: [
                    { key: 'origem', value: 'Alta Mogiana' },
                    { key: 'torra', value: 'Escura' },
                    { key: 'notas', value: 'Intenso, adocicado, sabor clássico' }
                ],
                certifications: ['SCA', 'BPF', 'Q-Grader', 'Rastreabilidade Completa'],
                roastInfo: {
                    roastedToOrder: true,
                    shelfLifeMonths: 12,
                    openConsumptionDaysBeans: 30,
                    openConsumptionDaysGround: 15
                },
                variants: [
                    {
                        _id: '658d10f8d10f8d10f8d10f43',
                        sku: 'AF-CORREGO-250-GRAO',
                        label: '250g - Em Grãos',
                        weightGrams: 250,
                        grindType: 'beans',
                        priceCents: 2890,
                        b2bPriceCents: 2290,
                        b2bMinQuantity: 10,
                        inventory: { quantity: 90, reserved: 0, stockStatus: 'in_stock' },
                        isActive: true
                    },
                    {
                        _id: '658d10f8d10f8d10f8d10f44',
                        sku: 'AF-CORREGO-250-ESPRESSO',
                        label: '250g - Moído (Espresso)',
                        weightGrams: 250,
                        grindType: 'espresso',
                        priceCents: 2890,
                        b2bPriceCents: 2290,
                        b2bMinQuantity: 10,
                        inventory: { quantity: 60, reserved: 0, stockStatus: 'in_stock' },
                        isActive: true
                    }
                ],
                media: [
                    {
                        url: '/assets/images/cafe/Café Córrego da Figueira.png',
                        thumbnailUrl: '/assets/images/cafe/Café Córrego da Figueira.png',
                        altText: 'Café Córrego da Figueira - tostado escuro e intenso',
                        type: 'main',
                        order: 0
                    }
                ],
                descriptions: {
                    pt_BR: 'Tostado escuro, intenso e adocicado. O sabor clássico para espresso e métodos encorpados.'
                },
                ratingSummary: {
                    average: 0,
                    reviewCount: 0,
                    distribution: { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 }
                },
                b2bCustomizable: true,
                subscriptionEligible: true,
                isActive: true,
                featured: true
            },
            {
                _id: '658d10f8d10f8d10f8d10f33',
                name: 'Café Blend Artesanal',
                slug: 'cafe-blend-artesanal',
                brand: 'Aroma & Fogo',
                productType: 'coffee',
                category: {
                    _id: '658d10f8d10f8d10f8d10f21',
                    name: 'Cafés Especiais',
                    slug: 'cafes-especiais'
                },
                attributes: [
                    { key: 'origem', value: 'Blend de Produtores Éticos' },
                    { key: 'torra', value: 'Média' },
                    { key: 'notas', value: 'Equilíbrio entre corpo e acidez' }
                ],
                certifications: ['SCA', 'BPF', 'Q-Grader', 'Rastreabilidade Completa'],
                roastInfo: {
                    roastedToOrder: true,
                    shelfLifeMonths: 12,
                    openConsumptionDaysBeans: 30,
                    openConsumptionDaysGround: 15
                },
                variants: [
                    {
                        _id: '658d10f8d10f8d10f8d10f45',
                        sku: 'AF-BLEND-250-GRAO',
                        label: '250g - Em Grãos',
                        weightGrams: 250,
                        grindType: 'beans',
                        priceCents: 2290,
                        b2bPriceCents: 1850,
                        b2bMinQuantity: 10,
                        inventory: { quantity: 150, reserved: 0, stockStatus: 'in_stock' },
                        isActive: true
                    }
                ],
                media: [
                    {
                        url: '/assets/images/cafe/Café Blend Artesanal 2.png',
                        thumbnailUrl: '/assets/images/cafe/Café Blend Artesanal 2.png',
                        altText: 'Café Blend Artesanal - equilíbrio perfeito entre corpo e acidez',
                        type: 'main',
                        order: 0
                    }
                ],
                descriptions: {
                    pt_BR: 'Equilíbrio perfeito entre corpo e acidez, versátil para todos os métodos de preparo.'
                },
                ratingSummary: {
                    average: 0,
                    reviewCount: 0,
                    distribution: { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 }
                },
                b2bCustomizable: true,
                subscriptionEligible: true,
                isActive: true,
                featured: true
            },
            {
                _id: '658d10f8d10f8d10f8d10f34',
                name: 'Moedor Elétrico Premium',
                slug: 'moedor-eletrico-premium',
                brand: 'Aroma & Fogo',
                productType: 'accessory',
                category: {
                    _id: '658d10f8d10f8d10f8d10f22',
                    name: 'Acessórios e Moedores',
                    slug: 'acessorios-e-moedores'
                },
                attributes: [
                    { key: 'tipo', value: 'Elétrico' },
                    { key: 'indicacao', value: 'Café italiano e espresso' }
                ],
                certifications: ['BPF'],
                roastInfo: null,
                variants: [
                    {
                        _id: '658d10f8d10f8d10f8d10f46',
                        sku: 'AF-MOEDOR-ELET-01',
                        label: 'Padrão Bivolt',
                        weightGrams: 1200,
                        grindType: null,
                        priceCents: 8990,
                        b2bPriceCents: 7490,
                        b2bMinQuantity: 5,
                        inventory: { quantity: 35, reserved: 0, stockStatus: 'in_stock' },
                        isActive: true
                    }
                ],
                media: [
                    {
                        url: '/assets/images/moedores/Moedor Eletrico.png',
                        thumbnailUrl: '/assets/images/moedores/Moedor Eletrico.png',
                        altText: 'Moedor Elétrico Premium - café italiano e espresso',
                        type: 'main',
                        order: 0
                    }
                ],
                descriptions: {
                    pt_BR: 'Moedor elétrico de alta potência para moagem precisa em café italiano e espresso.'
                },
                ratingSummary: {
                    average: 0,
                    reviewCount: 0,
                    distribution: { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 }
                },
                b2bCustomizable: false,
                subscriptionEligible: false,
                isActive: true,
                featured: true
            },
            {
                _id: '658d10f8d10f8d10f8d10f35',
                name: 'Moedor Manual',
                slug: 'moedor-manual',
                brand: 'Aroma & Fogo',
                productType: 'accessory',
                category: {
                    _id: '658d10f8d10f8d10f8d10f22',
                    name: 'Acessórios e Moedores',
                    slug: 'acessorios-e-moedores'
                },
                attributes: [
                    { key: 'tipo', value: 'Manual' },
                    { key: 'indicacao', value: 'Café artesanal (coado, prensa francesa)' }
                ],
                certifications: ['BPF'],
                roastInfo: null,
                variants: [
                    {
                        _id: '658d10f8d10f8d10f8d10f47',
                        sku: 'AF-MOEDOR-MAN-01',
                        label: 'Aço Inox',
                        weightGrams: 450,
                        grindType: null,
                        priceCents: 4990,
                        b2bPriceCents: 3990,
                        b2bMinQuantity: 5,
                        inventory: { quantity: 50, reserved: 0, stockStatus: 'in_stock' },
                        isActive: true
                    }
                ],
                media: [
                    {
                        url: '/assets/images/moedores/Moedor Manual 2.png',
                        thumbnailUrl: '/assets/images/moedores/Moedor Manual 2.png',
                        altText: 'Moedor Manual - café artesanal',
                        type: 'main',
                        order: 0
                    }
                ],
                descriptions: {
                    pt_BR: 'A simplicidade e precisão de moer o grão na hora para um café artesanal fresco.'
                },
                ratingSummary: {
                    average: 0,
                    reviewCount: 0,
                    distribution: { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 }
                },
                b2bCustomizable: false,
                subscriptionEligible: false,
                isActive: true,
                featured: false
            }
        ],
        coupons: [
            {
                _id: '658d10f8d10f8d10f8d10f51',
                code: 'VIP15',
                description: '15% OFF na primeira compra para inscritos na lista VIP',
                discountType: 'percentage',
                discountValue: 15,
                firstPurchaseOnly: true,
                isActive: true
            }
        ],
        reviews: [
            {
                _id: '658d10f8d10f8d10f8d10fc1',
                productId: '658d10f8d10f8d10f8d10f31',
                authorName: 'Mariana Silva',
                rating: 5,
                comment: 'Chegou com torra super recente! Notas de chocolate muito presentes.',
                tags: ['frescor', 'aroma', 'sabor'],
                likesCount: 2,
                verifiedPurchase: true,
                isActive: true,
                createdAt: '2026-12-19T22:30:00.000Z'
            }
        ]
    };

    async function request(path, fallbackFn) {
        try {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 1800);
            const response = await fetch(`${CONFIG.API_BASE_URL}${path}`, {
                headers: { Accept: 'application/json' },
                signal: controller.signal
            });
            clearTimeout(timer);

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            const data = await response.json();
            return { source: 'api', data };
        } catch (_err) {
            if (!CONFIG.USE_SEED_FALLBACK) {
                return { source: 'offline', data: null };
            }
            return { source: 'seed-fallback', data: fallbackFn() };
        }
    }

    const AromaAPI = {
        config: CONFIG,

        getCategories() {
            return request('/categories?isActive=true', () =>
                SEED_MIRROR.categories.filter((c) => c.isActive)
            );
        },

        getProducts(params = {}) {
            const query = new URLSearchParams();
            Object.entries(params).forEach(([key, value]) => {
                if (value !== undefined && value !== null && value !== '') {
                    query.set(key, String(value));
                }
            });
            const qs = query.toString() ? `?${query.toString()}` : '';

            return request(`/products${qs}`, () => {
                let items = SEED_MIRROR.products.filter((p) => p.isActive);
                if (params.featured === true || params.featured === 'true') {
                    items = items.filter((p) => p.featured);
                }
                if (params.category) {
                    items = items.filter((p) => p.category.slug === params.category);
                }
                if (params.productType) {
                    items = items.filter((p) => p.productType === params.productType);
                }
                if (params.grindType) {
                    items = items.filter((p) =>
                        p.variants.some((v) => v.isActive && v.grindType === params.grindType)
                    );
                }
                if (params.search) {
                    const term = params.search.toLowerCase();
                    items = items.filter(
                        (p) =>
                            p.name.toLowerCase().includes(term) ||
                            (p.descriptions?.pt_BR || '').toLowerCase().includes(term) ||
                            (p.attributes || []).some((a) => a.value.toLowerCase().includes(term))
                    );
                }
                return items;
            });
        },

        getProductBySlug(slug) {
            return request(`/products/${encodeURIComponent(slug)}`, () =>
                SEED_MIRROR.products.find((p) => p.slug === slug && p.isActive) || null
            );
        },

        getProductReviews(productId) {
            return request(`/products/${encodeURIComponent(productId)}/reviews`, () =>
                SEED_MIRROR.reviews.filter((r) => r.productId === productId && r.isActive)
            );
        },

        getActiveVipCoupon() {
            return request('/coupons/vip', () =>
                SEED_MIRROR.coupons.find((c) => c.isActive && c.firstPurchaseOnly) || null
            );
        }
    };

    window.AromaAPI = AromaAPI;
})();
