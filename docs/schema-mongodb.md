# Schema MongoDB — Aroma & Fogo (Specialty Coffee E-commerce & AI Agent)

Schema alinhado com toda a base de conhecimento (`knowledge-base/01` a `07`) e com o catálogo da loja **Aroma & Fogo** (`pages/site-cafe.html`).

---

## 1. `users`

Suporta clientes **Pessoa Física (PF)**, **Portal Corporativo B2B (PJ / CNPJ)** e administradores, além de CPF/CNPJ obrigatório para emissão de NF-e.

```js
{
  _id: ObjectId,
  email: String,                    // Único
  name: String,
  passwordHash: String,
  role: "customer" | "b2b" | "admin",
  personType: "pf" | "pj",          // PF (varejo) ou PJ (Portal B2B / NF-e)
  document: String,                 // CPF (11 dígitos) ou CNPJ (14 dígitos), apenas números ou formatado
  phone: String | null,
  avatarUrl: String | null,

  // Preenchido apenas para cadastros no Portal Corporativo (B2B)
  b2bProfile: {
    companyName: String,            // Razão social
    tradeName: String | null,       // Nome fantasia
    cnpj: String,                   // Obrigatório para B2B
    segment: "cafeteria" | "restaurante" | "hotel" | "varejo" | "empresa" | "outro",
    approvalStatus: "pending" | "approved" | "rejected", // Análise em até 2 dias úteis
    documentsSubmitted: Boolean,
    approvedAt: ISODate | null,
    minOrderCents: Number,          // Pedido mínimo diferenciado
    discountPercent: Number,        // Condições/preços especiais
    paymentTerms: String | null     // Ex: "Boleto 28 dias"
  } | null,

  preferences: {
    language: "pt-BR" | "en-US",
    currency: "BRL" | "USD",
    preferredGrind: "beans" | "filter" | "espresso" | "french_press" | null
  },

  notificationsConfig: {
    emailEnabled: Boolean,
    marketingEmails: Boolean,
    orderUpdates: Boolean
  },

  addresses: [{
    _id: ObjectId,
    label: String,                  // "Casa", "Trabalho", "Cafeteria"
    recipientName: String,
    street: String,
    number: String,
    complement: String | null,
    neighborhood: String,
    city: String,
    state: String,                  // UF (2 letras)
    zipCode: String,
    isDefault: Boolean
  }],

  lastLoginAt: ISODate | null,
  loginAttempts: Number,
  createdAt: ISODate,
  updatedAt: ISODate,
  deletedAt: ISODate | null         // Soft delete
}
```

---

## 2. `categories`

```js
{
  _id: ObjectId,
  name: String,                     // "Cafés Especiais", "Acessórios e Moedores"
  slug: String,                     // Único, para URL
  description: String,
  parentId: ObjectId | null,        // null = categoria raiz
  isActive: Boolean,
  createdAt: ISODate,
  updatedAt: ISODate
}
```

---

## 3. `products`

Inclui informações de torra sob demanda, validade/conservação, certificações (SCA, BPF, Q-Graders, Rastreabilidade) e suporte a preços/customização B2B.

```js
{
  _id: ObjectId,
  name: String,                     // Ex: "Café Mamão Amarelo"
  slug: String,                     // Único
  brand: String,                    // "Aroma & Fogo"
  productType: "coffee" | "accessory",

  category: {
    _id: ObjectId,                  // Ref -> categories._id
    name: String,
    slug: String
  },

  // Atributos sensoriais, origem ou especificações técnicas
  attributes: [{
    key: String,                    // "origem", "torra", "notas", "processo", "voltagem"
    value: String
  }],

  // Certificações citadas na FAQ (SCA, BPF, Q-Graders, Rastreabilidade)
  certifications: [String],

  // Informações de frescor e conservação (para cafés; null para acessórios)
  roastInfo: {
    roastedToOrder: Boolean,        // Torra artesanal sob demanda
    shelfLifeMonths: Number,        // 12 meses (embalagem fechada)
    openConsumptionDaysBeans: Number,  // 30 dias em grãos
    openConsumptionDaysGround: Number  // 15 dias moído
  } | null,

  // Variações vendáveis (peso + moagem, ou modelo de acessório)
  variants: [{
    _id: ObjectId,
    sku: String,                    // Único na coleção
    label: String,                  // "250g - Em Grãos", "250g - Moído (Espresso)"
    weightGrams: Number,
    grindType: "beans" | "filter" | "espresso" | "french_press" | null,
    priceCents: Number,             // Preço varejo (PF)
    b2bPriceCents: Number | null,   // Preço especial B2B
    b2bMinQuantity: Number | null,  // Quantidade mínima B2B
    costPriceCents: Number,
    inventory: {
      quantity: Number,
      reserved: Number,
      stockStatus: "in_stock" | "low_stock" | "out_of_stock"
    },
    shippingDimensions: {
      weightGrams: Number,          // Peso bruto com embalagem (regra frete grátis <= 5kg)
      heightCm: Number,
      widthCm: Number,
      lengthCm: Number
    },
    isActive: Boolean
  }],

  media: [{
    url: String,
    thumbnailUrl: String,
    altText: String,
    type: "main" | "detail" | "packaging",
    order: Number
  }],

  descriptions: {
    pt_BR: String,
    en_US: String
  },

  ratingSummary: {
    average: Number,
    reviewCount: Number,
    distribution: { "5": Number, "4": Number, "3": Number, "2": Number, "1": Number }
  },

  b2bCustomizable: Boolean,         // Suporta blend/embalagem personalizada no Portal B2B
  subscriptionEligible: Boolean,
  isActive: Boolean,
  featured: Boolean,
  createdAt: ISODate,
  updatedAt: ISODate
}
```

---

## 4. `coupons`

Suporta promoções e o cupom de primeira compra VIP (`15% OFF`) exibido no site.

```js
{
  _id: ObjectId,
  code: String,                     // Único, maiúsculo (ex: "VIP15")
  description: String,
  discountType: "percentage" | "fixed_cents" | "free_shipping",
  discountValue: Number,            // Ex: 15 (para 15%) ou 2000 (para R$ 20,00)
  minOrderCents: Number,
  firstPurchaseOnly: Boolean,
  b2bOnly: Boolean,
  maxUses: Number | null,
  usedCount: Number,
  isActive: Boolean,
  validFrom: ISODate,
  validUntil: ISODate | null,
  createdAt: ISODate,
  updatedAt: ISODate
}
```

---

## 5. `carts`

```js
{
  _id: ObjectId,
  userId: ObjectId | null,          // null se visitante anônimo
  sessionId: String,
  items: [{
    productId: ObjectId,
    variantId: ObjectId,
    quantity: Number,
    addedAt: ISODate
  }],
  couponCode: String | null,
  updatedAt: ISODate,
  expiresAt: ISODate                // TTL Index (30 dias)
}
```

---

## 6. `orders`

Suporta entrega nacional (Correios/transportadoras + regra de frete grátis > R$ 299 Sul/Sudeste até 5kg), **retirada gratuita na loja física de Porto Alegre/RS**, emissão de **NF-e** para PF e PJ, e pedidos **B2B**.

```js
{
  _id: ObjectId,
  orderNumber: String,              // Único (ex: "ORD-2026-0001")
  userId: ObjectId,                 // Ref -> users._id
  orderChannel: "b2c" | "b2b",

  status: "pending_payment" | "confirmed" | "preparing" | "ready_for_pickup" | "shipped" | "delivered" | "cancelled",
  paymentStatus: "pending" | "paid" | "failed" | "refunded",

  deliveryMethod: "shipping" | "store_pickup",

  // Obrigatório quando deliveryMethod === "shipping"; null quando "store_pickup"
  shippingAddress: {
    recipientName: String,
    street: String,
    number: String,
    complement: String | null,
    neighborhood: String,
    city: String,
    state: String,
    zipCode: String
  } | null,

  // Preenchido quando deliveryMethod === "shipping"
  shipping: {
    carrier: String,                // "Correios PAC", "Correios SEDEX", "Jadlog"
    trackingCode: String | null,
    estimatedBusinessDaysMin: Number,
    estimatedBusinessDaysMax: Number,
    totalWeightGrams: Number,
    isFreeShipping: Boolean,        // Regra: > R$ 299,00 Sul/Sudeste via PAC até 5kg
    costCents: Number
  } | null,

  // Preenchido quando deliveryMethod === "store_pickup"
  pickupDetails: {
    storeName: String,              // "AROMA & FOGO - Porto Alegre"
    storeAddress: String,           // "Avenida teste 170, Bairro Exemplo, Porto Alegre - RS"
    estimatedBusinessDaysMin: Number, // 1
    estimatedBusinessDaysMax: Number, // 2
    readyForPickupAt: ISODate | null,
    pickedUpAt: ISODate | null
  } | null,

  // Nota Fiscal Eletrônica (NF-e emitida para TODOS os pedidos PF e PJ)
  invoice: {
    status: "pending" | "issued" | "cancelled",
    number: String | null,
    accessKey: String | null,
    recipientDocument: String,      // CPF ou CNPJ do comprador
    pdfUrl: String | null,
    issuedAt: ISODate | null
  },

  lineItems: [{
    productId: ObjectId,
    variantId: ObjectId,
    sku: String,
    productName: String,
    variantLabel: String,
    quantity: Number,
    unitPriceCents: Number,
    subtotalCents: Number
  }],

  couponCode: String | null,
  subtotalCents: Number,
  discountCents: Number,
  shippingCostCents: Number,
  grandTotalCents: Number,

  cancellationReason: String | null,
  paidAt: ISODate | null,
  shippedAt: ISODate | null,
  deliveredAt: ISODate | null,
  cancelledAt: ISODate | null,
  createdAt: ISODate,
  updatedAt: ISODate
}
```

---

## 7. `payments`

Suporta Pix, Boleto e Cartão de Crédito em até **6x sem juros** (Visa, Mastercard, Elo, Amex), sem armazenar dados completos do cartão (PCI-DSS).

```js
{
  _id: ObjectId,
  orderId: ObjectId,                // Ref -> orders._id
  userId: ObjectId,                 // Ref -> users._id
  method: "credit_card" | "pix" | "boleto",
  gateway: String,                  // "mercadopago", "stripe", "asaas"
  status: "pending" | "completed" | "failed" | "refunded",
  amountCents: Number,
  installments: Number,             // 1 a 6 (sem juros no cartão; 1 para pix/boleto)
  cardBrand: "visa" | "mastercard" | "elo" | "amex" | null,
  cardLast4: String | null,         // Apenas últimos 4 dígitos (nunca cartão completo)
  transactionId: String,            // ID externo do gateway (único)
  rawResponse: Object,              // Payload de auditoria/webhook
  paidAt: ISODate | null,
  expiresAt: ISODate | null,        // Vencimento de boleto ou QR Code Pix
  createdAt: ISODate,
  updatedAt: ISODate
}
```

---

## 8. `returns`

Suporta a política de **Trocas e Devoluções** (`04_trocas_e_devolucoes.md`): direito de arrependimento (7 dias corridos) e produto com defeito (com envio de fotos, análise em até 5 dias úteis e reembolso em até 10 dias úteis).

```js
{
  _id: ObjectId,
  returnNumber: String,             // Único (ex: "RET-2026-0001")
  orderId: ObjectId,                // Ref -> orders._id
  userId: ObjectId,                 // Ref -> users._id
  type: "regret" | "defect",        // Arrependimento (7 dias) ou Defeito
  resolution: "refund" | "exchange",
  status: "requested" | "analyzing" | "approved" | "rejected" | "completed",
  reason: String,
  photoUrls: [String],              // Fotos do produto (especialmente para defeito)
  items: [{
    productId: ObjectId,
    variantId: ObjectId,
    sku: String,
    quantity: Number
  }],
  returnShippingPaidByStore: Boolean, // Frete de devolução por conta da loja
  refundAmountCents: Number,          // Inclui frete original no direito de arrependimento
  requestedAt: ISODate,
  analyzedAt: ISODate | null,
  completedAt: ISODate | null,
  createdAt: ISODate,
  updatedAt: ISODate
}
```

---

## 9. `courses`

Suporta os **Cursos de Barista**, métodos de extração e sensorial (`07_geral.md`).

```js
{
  _id: ObjectId,
  title: String,                    // Ex: "Curso de Barista Iniciante"
  slug: String,                     // Único
  category: "barista" | "extraction" | "sensory",
  description: String,
  instructor: String,
  location: String,                 // "AROMA & FOGO - Porto Alegre/RS"
  scheduledAt: ISODate,
  durationHours: Number,
  priceCents: Number,
  maxSpots: Number,
  enrolledCount: Number,
  isActive: Boolean,
  createdAt: ISODate,
  updatedAt: ISODate
}
```

---

## 10. `bookings`

Agendamentos de **visitas guiadas à torrefação** e **inscrições em cursos** (`07_geral.md`).

```js
{
  _id: ObjectId,
  userId: ObjectId | null,          // Pode ser visitante ou cliente logado
  type: "roastery_visit" | "course_enrollment",
  courseId: ObjectId | null,        // Preenchido quando type === "course_enrollment"
  visitorName: String,
  visitorEmail: String,
  visitorPhone: String,
  participantsCount: Number,
  scheduledDate: ISODate,
  status: "pending" | "confirmed" | "cancelled" | "completed",
  notes: String | null,
  createdAt: ISODate,
  updatedAt: ISODate
}
```

---

## 11. `reviews`

```js
{
  _id: ObjectId,
  userId: ObjectId,
  productId: ObjectId,
  orderId: ObjectId,
  rating: Number,                   // 1 a 5
  comment: String,
  tags: [String],
  likesCount: Number,
  verifiedPurchase: Boolean,
  isActive: Boolean,
  createdAt: ISODate
}
```

---

## 12. `notifications`

```js
{
  _id: ObjectId,
  userId: ObjectId,
  type: "order" | "payment" | "shipping" | "pickup" | "return" | "b2b" | "marketing",
  title: String,
  body: String,
  payload: Object,
  read: Boolean,
  createdAt: ISODate
}
```

---

## 13. `logs`

```js
{
  _id: ObjectId,
  userId: ObjectId | null,
  action: String,
  details: Object,
  createdAt: ISODate                // TTL Index (90 dias)
}
```

---

## Índices Essenciais (MongoDB)

Todos os índices abaixo são criados automaticamente por `scripts/init-db.js`:

- `users`: `email` (unique), `document` (unique, sparse), `b2bProfile.cnpj` (unique, sparse), `deletedAt` (sparse)
- `categories`: `slug` (unique)
- `products`: `slug` (unique), `variants.sku` (unique), `{ "category._id": 1, isActive: 1 }`, `{ "attributes.key": 1, "attributes.value": 1 }`
- `coupons`: `code` (unique)
- `carts`: `userId`, `expiresAt` (TTL `expireAfterSeconds: 0`)
- `orders`: `orderNumber` (unique), `{ userId: 1, createdAt: -1 }`, `{ status: 1, createdAt: -1 }`
- `payments`: `orderId`, `transactionId` (unique, sparse)
- `returns`: `returnNumber` (unique), `orderId`, `{ userId: 1, createdAt: -1 }`
- `courses`: `slug` (unique), `{ scheduledAt: 1, isActive: 1 }`
- `bookings`: `{ type: 1, scheduledDate: 1 }`, `userId`, `courseId`
- `reviews`: `{ productId: 1, createdAt: -1 }`, `{ userId: 1, productId: 1 }` (unique)
- `notifications`: `{ userId: 1, read: 1, createdAt: -1 }`
- `logs`: `createdAt` (TTL 90 dias = `7776000` segundos)
