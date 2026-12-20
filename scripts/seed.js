db = db.getSiblingDB("specialty_coffee");

const now = new Date();
const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
const fifteenDaysFromNow = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000);
const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

// IDs fixos centralizados para manter integridade referencial e idempotência
const IDS = {
  userPF: ObjectId("658d10f8d10f8d10f8d10f01"),
  userB2B: ObjectId("658d10f8d10f8d10f8d10f02"),
  addressPF: ObjectId("658d10f8d10f8d10f8d10f11"),
  addressB2B: ObjectId("658d10f8d10f8d10f8d10f12"),

  catCafes: ObjectId("658d10f8d10f8d10f8d10f21"),
  catAcessorios: ObjectId("658d10f8d10f8d10f8d10f22"),

  prodMamao: ObjectId("658d10f8d10f8d10f8d10f31"),
  varMamaoGrao: ObjectId("658d10f8d10f8d10f8d10f41"),
  varMamaoCoado: ObjectId("658d10f8d10f8d10f8d10f42"),

  prodCorrego: ObjectId("658d10f8d10f8d10f8d10f32"),
  varCorregoGrao: ObjectId("658d10f8d10f8d10f8d10f43"),
  varCorregoEspresso: ObjectId("658d10f8d10f8d10f8d10f44"),

  prodBlend: ObjectId("658d10f8d10f8d10f8d10f33"),
  varBlendGrao: ObjectId("658d10f8d10f8d10f8d10f45"),

  prodMoedorEletrico: ObjectId("658d10f8d10f8d10f8d10f34"),
  varMoedorEletrico: ObjectId("658d10f8d10f8d10f8d10f46"),

  prodMoedorManual: ObjectId("658d10f8d10f8d10f8d10f35"),
  varMoedorManual: ObjectId("658d10f8d10f8d10f8d10f47"),

  couponVip: ObjectId("658d10f8d10f8d10f8d10f51"),
  cart: ObjectId("658d10f8d10f8d10f8d10f61"),

  orderDelivery: ObjectId("658d10f8d10f8d10f8d10f71"),
  orderPickup: ObjectId("658d10f8d10f8d10f8d10f72"),

  paymentCard: ObjectId("658d10f8d10f8d10f8d10f81"),
  paymentPix: ObjectId("658d10f8d10f8d10f8d10f82"),

  returnReq: ObjectId("658d10f8d10f8d10f8d10f91"),
  courseBarista: ObjectId("658d10f8d10f8d10f8d10fa1"),
  bookingVisit: ObjectId("658d10f8d10f8d10f8d10fb1"),
  bookingCourse: ObjectId("658d10f8d10f8d10f8d10fb2"),

  review: ObjectId("658d10f8d10f8d10f8d10fc1"),
  notification: ObjectId("658d10f8d10f8d10f8d10fd1"),
  log: ObjectId("658d10f8d10f8d10f8d10fe1")
};

/**
 * Insere ou atualiza documentos pelo _id (idempotente).
 * Permite rodar o seed várias vezes sem erro de chave duplicada.
 */
function upsertSeed(collectionName, docs) {
  const operations = docs.map((doc) => ({
    replaceOne: {
      filter: { _id: doc._id },
      replacement: doc,
      upsert: true
    }
  }));

  const result = db.getCollection(collectionName).bulkWrite(operations);
  print(
    `[OK] ${collectionName}: ${result.upsertedCount} inserido(s), ${result.modifiedCount} atualizado(s).`
  );
}

// =============================================================================
// 1. users (1 cliente PF + 1 cliente Portal Corporativo B2B)
// =============================================================================
upsertSeed("users", [
  {
    _id: IDS.userPF,
    email: "cliente@aromaefogo.com.br",
    name: "Mariana Silva",
    passwordHash: "$2b$10$5Z4pX6oBwKv5e5e5e5e5e5e5e5e5e5e5e5e5e5e5e5e5e5e5e5e5e5e5e5e5e5e5",
    role: "customer",
    personType: "pf",
    document: "12345678901",
    phone: "(51) 99999-0001",
    avatarUrl: null,
    b2bProfile: null,
    preferences: {
      language: "pt-BR",
      currency: "BRL",
      preferredGrind: "beans"
    },
    notificationsConfig: {
      emailEnabled: true,
      marketingEmails: true,
      orderUpdates: true
    },
    addresses: [
      {
        _id: IDS.addressPF,
        label: "Casa",
        recipientName: "Mariana Silva",
        street: "Rua dos Andradas",
        number: "450",
        complement: "Apto 304",
        neighborhood: "Centro Histórico",
        city: "Porto Alegre",
        state: "RS",
        zipCode: "90020-001",
        isDefault: true
      }
    ],
    lastLoginAt: now,
    loginAttempts: 0,
    createdAt: now,
    updatedAt: now,
    deletedAt: null
  },
  {
    _id: IDS.userB2B,
    email: "compras@cafeteriasul.com.br",
    name: "Carlos Eduardo Mendes",
    passwordHash: "$2b$10$8A9pX6oBwKv5e5e5e5e5e5e5e5e5e5e5e5e5e5e5e5e5e5e5e5e5e5e5e5e5e5e5",
    role: "b2b",
    personType: "pj",
    document: "12345678000199",
    phone: "(51) 3333-4444",
    avatarUrl: null,
    b2bProfile: {
      companyName: "Cafeteria Sul Comércio de Alimentos Ltda",
      tradeName: "Cafeteria Sul",
      cnpj: "12345678000199",
      segment: "cafeteria",
      approvalStatus: "approved",
      documentsSubmitted: true,
      approvedAt: now,
      minOrderCents: 50000,
      discountPercent: 18,
      paymentTerms: "Boleto 28 dias"
    },
    preferences: {
      language: "pt-BR",
      currency: "BRL",
      preferredGrind: "beans"
    },
    notificationsConfig: {
      emailEnabled: true,
      marketingEmails: false,
      orderUpdates: true
    },
    addresses: [
      {
        _id: IDS.addressB2B,
        label: "Cafeteria Matriz",
        recipientName: "Cafeteria Sul - Recebimento",
        street: "Av. Padre Chagas",
        number: "210",
        complement: "Loja 02",
        neighborhood: "Moinhos de Vento",
        city: "Porto Alegre",
        state: "RS",
        zipCode: "90570-080",
        isDefault: true
      }
    ],
    lastLoginAt: now,
    loginAttempts: 0,
    createdAt: now,
    updatedAt: now,
    deletedAt: null
  }
]);

// =============================================================================
// 2. categories
// =============================================================================
upsertSeed("categories", [
  {
    _id: IDS.catCafes,
    name: "Cafés Especiais",
    slug: "cafes-especiais",
    description: "Grãos selecionados direto da fazenda, torrados artesanalmente sob demanda.",
    parentId: null,
    isActive: true,
    createdAt: now,
    updatedAt: now
  },
  {
    _id: IDS.catAcessorios,
    name: "Acessórios e Moedores",
    slug: "acessorios-e-moedores",
    description: "Moedores de precisão e equipamentos para o barista caseiro.",
    parentId: null,
    isActive: true,
    createdAt: now,
    updatedAt: now
  }
]);

// =============================================================================
// 3. products (Catálogo Aroma & Fogo alinhado com site-cafe.html e FAQ)
// =============================================================================
const defaultCertifications = ["SCA", "BPF", "Q-Grader", "Rastreabilidade Completa"];
const defaultRoastInfo = {
  roastedToOrder: true,
  shelfLifeMonths: 12,
  openConsumptionDaysBeans: 30,
  openConsumptionDaysGround: 15
};

upsertSeed("products", [
  {
    _id: IDS.prodMamao,
    name: "Café Mamão Amarelo",
    slug: "cafe-mamao-amarelo",
    brand: "Aroma & Fogo",
    productType: "coffee",
    category: {
      _id: IDS.catCafes,
      name: "Cafés Especiais",
      slug: "cafes-especiais"
    },
    attributes: [
      { key: "origem", value: "Sul de Minas" },
      { key: "torra", value: "Média" },
      { key: "notas", value: "Chocolate belga, caramelo e frutas vermelhas" },
      { key: "processo", value: "Natural" }
    ],
    certifications: defaultCertifications,
    roastInfo: defaultRoastInfo,
    variants: [
      {
        _id: IDS.varMamaoGrao,
        sku: "AF-MAMAO-250-GRAO",
        label: "250g - Em Grãos",
        weightGrams: 250,
        grindType: "beans",
        priceCents: 2490,
        b2bPriceCents: 1990,
        b2bMinQuantity: 10,
        costPriceCents: 1250,
        inventory: { quantity: 120, reserved: 2, stockStatus: "in_stock" },
        shippingDimensions: { weightGrams: 300, heightCm: 20, widthCm: 12, lengthCm: 8 },
        isActive: true
      },
      {
        _id: IDS.varMamaoCoado,
        sku: "AF-MAMAO-250-COADO",
        label: "250g - Moído (Coado)",
        weightGrams: 250,
        grindType: "filter",
        priceCents: 2490,
        b2bPriceCents: 1990,
        b2bMinQuantity: 10,
        costPriceCents: 1250,
        inventory: { quantity: 80, reserved: 0, stockStatus: "in_stock" },
        shippingDimensions: { weightGrams: 300, heightCm: 20, widthCm: 12, lengthCm: 8 },
        isActive: true
      }
    ],
    media: [
      {
        url: "/assets/images/cafe/Café Mamão Amarelo.png",
        thumbnailUrl: "/assets/images/cafe/Café Mamão Amarelo.png",
        altText: "Café Mamão Amarelo - notas de chocolate e frutas vermelhas",
        type: "main",
        order: 0
      }
    ],
    descriptions: {
      pt_BR: "Notas de chocolate belga, caramelo e frutas vermelhas. Torrado artesanalmente sob demanda.",
      en_US: "Notes of Belgian chocolate, caramel, and red berries. Artisanally roasted to order."
    },
    ratingSummary: {
      average: 4.9,
      reviewCount: 1,
      distribution: { "5": 1, "4": 0, "3": 0, "2": 0, "1": 0 }
    },
    b2bCustomizable: true,
    subscriptionEligible: true,
    isActive: true,
    featured: true,
    createdAt: now,
    updatedAt: now
  },
  {
    _id: IDS.prodCorrego,
    name: "Café Córrego da Figueira",
    slug: "cafe-corrego-da-figueira",
    brand: "Aroma & Fogo",
    productType: "coffee",
    category: {
      _id: IDS.catCafes,
      name: "Cafés Especiais",
      slug: "cafes-especiais"
    },
    attributes: [
      { key: "origem", value: "Alta Mogiana" },
      { key: "torra", value: "Escura" },
      { key: "notas", value: "Intenso, adocicado, sabor clássico" }
    ],
    certifications: defaultCertifications,
    roastInfo: defaultRoastInfo,
    variants: [
      {
        _id: IDS.varCorregoGrao,
        sku: "AF-CORREGO-250-GRAO",
        label: "250g - Em Grãos",
        weightGrams: 250,
        grindType: "beans",
        priceCents: 2890,
        b2bPriceCents: 2290,
        b2bMinQuantity: 10,
        costPriceCents: 1450,
        inventory: { quantity: 90, reserved: 0, stockStatus: "in_stock" },
        shippingDimensions: { weightGrams: 300, heightCm: 20, widthCm: 12, lengthCm: 8 },
        isActive: true
      },
      {
        _id: IDS.varCorregoEspresso,
        sku: "AF-CORREGO-250-ESPRESSO",
        label: "250g - Moído (Espresso)",
        weightGrams: 250,
        grindType: "espresso",
        priceCents: 2890,
        b2bPriceCents: 2290,
        b2bMinQuantity: 10,
        costPriceCents: 1450,
        inventory: { quantity: 60, reserved: 0, stockStatus: "in_stock" },
        shippingDimensions: { weightGrams: 300, heightCm: 20, widthCm: 12, lengthCm: 8 },
        isActive: true
      }
    ],
    media: [
      {
        url: "/assets/images/cafe/Café Córrego da Figueira.png",
        thumbnailUrl: "/assets/images/cafe/Café Córrego da Figueira.png",
        altText: "Café Córrego da Figueira - tostado escuro e intenso",
        type: "main",
        order: 0
      }
    ],
    descriptions: {
      pt_BR: "Tostado escuro, intenso e adocicado. O sabor clássico para espresso e métodos encorpados.",
      en_US: "Dark roast, intense and sweet. A classic profile for espresso."
    },
    ratingSummary: {
      average: 0,
      reviewCount: 0,
      distribution: { "5": 0, "4": 0, "3": 0, "2": 0, "1": 0 }
    },
    b2bCustomizable: true,
    subscriptionEligible: true,
    isActive: true,
    featured: true,
    createdAt: now,
    updatedAt: now
  },
  {
    _id: IDS.prodBlend,
    name: "Café Blend Artesanal",
    slug: "cafe-blend-artesanal",
    brand: "Aroma & Fogo",
    productType: "coffee",
    category: {
      _id: IDS.catCafes,
      name: "Cafés Especiais",
      slug: "cafes-especiais"
    },
    attributes: [
      { key: "origem", value: "Blend de Produtores Éticos" },
      { key: "torra", value: "Média" },
      { key: "notas", value: "Equilíbrio entre corpo e acidez" }
    ],
    certifications: defaultCertifications,
    roastInfo: defaultRoastInfo,
    variants: [
      {
        _id: IDS.varBlendGrao,
        sku: "AF-BLEND-250-GRAO",
        label: "250g - Em Grãos",
        weightGrams: 250,
        grindType: "beans",
        priceCents: 2290,
        b2bPriceCents: 1850,
        b2bMinQuantity: 10,
        costPriceCents: 1100,
        inventory: { quantity: 150, reserved: 0, stockStatus: "in_stock" },
        shippingDimensions: { weightGrams: 300, heightCm: 20, widthCm: 12, lengthCm: 8 },
        isActive: true
      }
    ],
    media: [
      {
        url: "/assets/images/cafe/Café Blend Artesanal 2.png",
        thumbnailUrl: "/assets/images/cafe/Café Blend Artesanal 2.png",
        altText: "Café Blend Artesanal - equilíbrio perfeito entre corpo e acidez",
        type: "main",
        order: 0
      }
    ],
    descriptions: {
      pt_BR: "Equilíbrio perfeito entre corpo e acidez, versátil para todos os métodos de preparo.",
      en_US: "Perfect balance between body and acidity, great for all brewing methods."
    },
    ratingSummary: {
      average: 0,
      reviewCount: 0,
      distribution: { "5": 0, "4": 0, "3": 0, "2": 0, "1": 0 }
    },
    b2bCustomizable: true,
    subscriptionEligible: true,
    isActive: true,
    featured: true,
    createdAt: now,
    updatedAt: now
  },
  {
    _id: IDS.prodMoedorEletrico,
    name: "Moedor Elétrico Premium",
    slug: "moedor-eletrico-premium",
    brand: "Aroma & Fogo",
    productType: "accessory",
    category: {
      _id: IDS.catAcessorios,
      name: "Acessórios e Moedores",
      slug: "acessorios-e-moedores"
    },
    attributes: [
      { key: "tipo", value: "Elétrico" },
      { key: "indicacao", value: "Café italiano e espresso" }
    ],
    certifications: ["BPF"],
    roastInfo: null,
    variants: [
      {
        _id: IDS.varMoedorEletrico,
        sku: "AF-MOEDOR-ELET-01",
        label: "Padrão Bivolt",
        weightGrams: 1200,
        grindType: null,
        priceCents: 8990,
        b2bPriceCents: 7490,
        b2bMinQuantity: 5,
        costPriceCents: 4500,
        inventory: { quantity: 35, reserved: 0, stockStatus: "in_stock" },
        shippingDimensions: { weightGrams: 1450, heightCm: 25, widthCm: 15, lengthCm: 15 },
        isActive: true
      }
    ],
    media: [
      {
        url: "/assets/images/moedores/Moedor Eletrico.png",
        thumbnailUrl: "/assets/images/moedores/Moedor Eletrico.png",
        altText: "Moedor Elétrico Premium - café italiano e espresso",
        type: "main",
        order: 0
      }
    ],
    descriptions: {
      pt_BR: "Moedor elétrico de alta potência para moagem precisa em café italiano e espresso.",
      en_US: "High-power electric grinder for espresso and moka pot."
    },
    ratingSummary: {
      average: 0,
      reviewCount: 0,
      distribution: { "5": 0, "4": 0, "3": 0, "2": 0, "1": 0 }
    },
    b2bCustomizable: false,
    subscriptionEligible: false,
    isActive: true,
    featured: true,
    createdAt: now,
    updatedAt: now
  },
  {
    _id: IDS.prodMoedorManual,
    name: "Moedor Manual",
    slug: "moedor-manual",
    brand: "Aroma & Fogo",
    productType: "accessory",
    category: {
      _id: IDS.catAcessorios,
      name: "Acessórios e Moedores",
      slug: "acessorios-e-moedores"
    },
    attributes: [
      { key: "tipo", value: "Manual" },
      { key: "indicacao", value: "Café artesanal (coado, prensa francesa)" }
    ],
    certifications: ["BPF"],
    roastInfo: null,
    variants: [
      {
        _id: IDS.varMoedorManual,
        sku: "AF-MOEDOR-MAN-01",
        label: "Aço Inox",
        weightGrams: 450,
        grindType: null,
        priceCents: 4990,
        b2bPriceCents: 3990,
        b2bMinQuantity: 5,
        costPriceCents: 2400,
        inventory: { quantity: 50, reserved: 0, stockStatus: "in_stock" },
        shippingDimensions: { weightGrams: 600, heightCm: 20, widthCm: 10, lengthCm: 10 },
        isActive: true
      }
    ],
    media: [
      {
        url: "/assets/images/moedores/Moedor Manual 2.png",
        thumbnailUrl: "/assets/images/moedores/Moedor Manual 2.png",
        altText: "Moedor Manual - café artesanal",
        type: "main",
        order: 0
      }
    ],
    descriptions: {
      pt_BR: "A simplicidade e precisão de moer o grão na hora para um café artesanal fresco.",
      en_US: "Manual coffee grinder for freshly ground artisan coffee."
    },
    ratingSummary: {
      average: 0,
      reviewCount: 0,
      distribution: { "5": 0, "4": 0, "3": 0, "2": 0, "1": 0 }
    },
    b2bCustomizable: false,
    subscriptionEligible: false,
    isActive: true,
    featured: false,
    createdAt: now,
    updatedAt: now
  }
]);

// =============================================================================
// 4. coupons (Lista VIP 15% OFF na primeira compra)
// =============================================================================
upsertSeed("coupons", [
  {
    _id: IDS.couponVip,
    code: "VIP15",
    description: "15% OFF na primeira compra para inscritos na lista VIP",
    discountType: "percentage",
    discountValue: 15,
    minOrderCents: 0,
    firstPurchaseOnly: true,
    b2bOnly: false,
    maxUses: null,
    usedCount: 1,
    isActive: true,
    validFrom: now,
    validUntil: null,
    createdAt: now,
    updatedAt: now
  }
]);

// =============================================================================
// 5. carts
// =============================================================================
upsertSeed("carts", [
  {
    _id: IDS.cart,
    userId: IDS.userPF,
    sessionId: "sess-aroma-001",
    items: [
      {
        productId: IDS.prodMamao,
        variantId: IDS.varMamaoGrao,
        quantity: 2,
        addedAt: now
      }
    ],
    couponCode: "VIP15",
    updatedAt: now,
    expiresAt: thirtyDaysFromNow
  }
]);

// =============================================================================
// 6. orders (1 pedido com entrega nacional + 1 pedido com retirada na loja POA)
// =============================================================================
upsertSeed("orders", [
  {
    _id: IDS.orderDelivery,
    orderNumber: "ORD-2026-0001",
    userId: IDS.userPF,
    orderChannel: "b2c",
    status: "delivered",
    paymentStatus: "paid",
    deliveryMethod: "shipping",
    shippingAddress: {
      recipientName: "Mariana Silva",
      street: "Rua dos Andradas",
      number: "450",
      complement: "Apto 304",
      neighborhood: "Centro Histórico",
      city: "Porto Alegre",
      state: "RS",
      zipCode: "90020-001"
    },
    shipping: {
      carrier: "Correios PAC",
      trackingCode: "BR123456789BR",
      estimatedBusinessDaysMin: 5,
      estimatedBusinessDaysMax: 7,
      totalWeightGrams: 1750,
      isFreeShipping: false,
      costCents: 1890
    },
    pickupDetails: null,
    invoice: {
      status: "issued",
      number: "000123",
      accessKey: "43261212345678000199550010000001231000001234",
      recipientDocument: "12345678901",
      pdfUrl: "https://nfe.aromaefogo.com.br/000123.pdf",
      issuedAt: now
    },
    lineItems: [
      {
        productId: IDS.prodMamao,
        variantId: IDS.varMamaoGrao,
        sku: "AF-MAMAO-250-GRAO",
        productName: "Café Mamão Amarelo",
        variantLabel: "250g - Em Grãos",
        quantity: 2,
        unitPriceCents: 2490,
        subtotalCents: 4980
      },
      {
        productId: IDS.prodMoedorEletrico,
        variantId: IDS.varMoedorEletrico,
        sku: "AF-MOEDOR-ELET-01",
        productName: "Moedor Elétrico Premium",
        variantLabel: "Padrão Bivolt",
        quantity: 1,
        unitPriceCents: 8990,
        subtotalCents: 8990
      }
    ],
    couponCode: null,
    subtotalCents: 13970,
    discountCents: 0,
    shippingCostCents: 1890,
    grandTotalCents: 15860,
    cancellationReason: null,
    paidAt: now,
    shippedAt: now,
    deliveredAt: now,
    cancelledAt: null,
    createdAt: now,
    updatedAt: now
  },
  {
    _id: IDS.orderPickup,
    orderNumber: "ORD-2026-0002",
    userId: IDS.userPF,
    orderChannel: "b2c",
    status: "ready_for_pickup",
    paymentStatus: "paid",
    deliveryMethod: "store_pickup",
    shippingAddress: null,
    shipping: null,
    pickupDetails: {
      storeName: "AROMA & FOGO - Porto Alegre",
      storeAddress: "Avenida teste 170, Bairro Exemplo, Porto Alegre - RS",
      estimatedBusinessDaysMin: 1,
      estimatedBusinessDaysMax: 2,
      readyForPickupAt: now,
      pickedUpAt: null
    },
    invoice: {
      status: "issued",
      number: "000124",
      accessKey: "43261212345678000199550010000001241000001245",
      recipientDocument: "12345678901",
      pdfUrl: "https://nfe.aromaefogo.com.br/000124.pdf",
      issuedAt: now
    },
    lineItems: [
      {
        productId: IDS.prodCorrego,
        variantId: IDS.varCorregoEspresso,
        sku: "AF-CORREGO-250-ESPRESSO",
        productName: "Café Córrego da Figueira",
        variantLabel: "250g - Moído (Espresso)",
        quantity: 1,
        unitPriceCents: 2890,
        subtotalCents: 2890
      }
    ],
    couponCode: null,
    subtotalCents: 2890,
    discountCents: 0,
    shippingCostCents: 0,
    grandTotalCents: 2890,
    cancellationReason: null,
    paidAt: now,
    shippedAt: null,
    deliveredAt: null,
    cancelledAt: null,
    createdAt: now,
    updatedAt: now
  }
]);

// =============================================================================
// 7. payments (Cartão 3x sem juros + Pix)
// =============================================================================
upsertSeed("payments", [
  {
    _id: IDS.paymentCard,
    orderId: IDS.orderDelivery,
    userId: IDS.userPF,
    method: "credit_card",
    gateway: "mercadopago",
    status: "completed",
    amountCents: 15860,
    installments: 3,
    cardBrand: "visa",
    cardLast4: "4242",
    transactionId: "TXN-AF-20260001",
    rawResponse: { approved: true },
    paidAt: now,
    expiresAt: null,
    createdAt: now,
    updatedAt: now
  },
  {
    _id: IDS.paymentPix,
    orderId: IDS.orderPickup,
    userId: IDS.userPF,
    method: "pix",
    gateway: "mercadopago",
    status: "completed",
    amountCents: 2890,
    installments: 1,
    cardBrand: null,
    cardLast4: null,
    transactionId: "TXN-AF-20260002",
    rawResponse: { approved: true, pixInstant: true },
    paidAt: now,
    expiresAt: null,
    createdAt: now,
    updatedAt: now
  }
]);

// =============================================================================
// 8. returns (Exemplo de solicitação de devolução / troca)
// =============================================================================
upsertSeed("returns", [
  {
    _id: IDS.returnReq,
    returnNumber: "RET-2026-0001",
    orderId: IDS.orderDelivery,
    userId: IDS.userPF,
    type: "defect",
    resolution: "exchange",
    status: "analyzing",
    reason: "Embalagem do moedor chegou amassada no transporte",
    photoUrls: ["https://cdn.aromaefogo.com.br/returns/ret-2026-0001-1.jpg"],
    items: [
      {
        productId: IDS.prodMoedorEletrico,
        variantId: IDS.varMoedorEletrico,
        sku: "AF-MOEDOR-ELET-01",
        quantity: 1
      }
    ],
    returnShippingPaidByStore: true,
    refundAmountCents: 8990,
    requestedAt: now,
    analyzedAt: null,
    completedAt: null,
    createdAt: now,
    updatedAt: now
  }
]);

// =============================================================================
// 9. courses (Cursos de Barista, Extração e Sensorial)
// =============================================================================
upsertSeed("courses", [
  {
    _id: IDS.courseBarista,
    title: "Curso de Barista e Métodos de Extração",
    slug: "curso-barista-metodos-extracao",
    category: "barista",
    description: "Aprenda na prática regulagem de moagem, espresso e métodos filtrados com nossos Q-Graders.",
    instructor: "Lucas Ferreira (Q-Grader)",
    location: "AROMA & FOGO - Avenida teste 170, Porto Alegre - RS",
    scheduledAt: fifteenDaysFromNow,
    durationHours: 6,
    priceCents: 35000,
    maxSpots: 12,
    enrolledCount: 1,
    isActive: true,
    createdAt: now,
    updatedAt: now
  }
]);

// =============================================================================
// 10. bookings (Visita guiada à torrefação + Inscrição em curso)
// =============================================================================
upsertSeed("bookings", [
  {
    _id: IDS.bookingVisit,
    userId: IDS.userPF,
    type: "roastery_visit",
    courseId: null,
    visitorName: "Mariana Silva",
    visitorEmail: "cliente@aromaefogo.com.br",
    visitorPhone: "(51) 99999-0001",
    participantsCount: 2,
    scheduledDate: sevenDaysFromNow,
    status: "confirmed",
    notes: "Interesse em conhecer o processo de torra artesanal sob demanda.",
    createdAt: now,
    updatedAt: now
  },
  {
    _id: IDS.bookingCourse,
    userId: IDS.userPF,
    type: "course_enrollment",
    courseId: IDS.courseBarista,
    visitorName: "Mariana Silva",
    visitorEmail: "cliente@aromaefogo.com.br",
    visitorPhone: "(51) 99999-0001",
    participantsCount: 1,
    scheduledDate: fifteenDaysFromNow,
    status: "confirmed",
    notes: null,
    createdAt: now,
    updatedAt: now
  }
]);

// =============================================================================
// 11. reviews
// =============================================================================
upsertSeed("reviews", [
  {
    _id: IDS.review,
    userId: IDS.userPF,
    productId: IDS.prodMamao,
    orderId: IDS.orderDelivery,
    rating: 5,
    comment: "Chegou com torra super recente! Notas de chocolate muito presentes.",
    tags: ["frescor", "aroma", "sabor"],
    likesCount: 2,
    verifiedPurchase: true,
    isActive: true,
    createdAt: now
  }
]);

// =============================================================================
// 12. notifications
// =============================================================================
upsertSeed("notifications", [
  {
    _id: IDS.notification,
    userId: IDS.userPF,
    type: "pickup",
    title: "Seu pedido está pronto para retirada!",
    body: "O pedido ORD-2026-0002 já pode ser retirado na loja Aroma & Fogo (Porto Alegre/RS). Leve documento com foto.",
    payload: { orderId: IDS.orderPickup, status: "ready_for_pickup" },
    read: false,
    createdAt: now
  }
]);

// =============================================================================
// 13. logs
// =============================================================================
upsertSeed("logs", [
  {
    _id: IDS.log,
    userId: IDS.userPF,
    action: "order_created",
    details: { ip: "127.0.0.1", userAgent: "Mozilla/5.0", orderId: IDS.orderDelivery },
    createdAt: now
  }
]);

print("[DONE] Seed do banco 'specialty_coffee' concluído com sucesso (13 coleções).");
