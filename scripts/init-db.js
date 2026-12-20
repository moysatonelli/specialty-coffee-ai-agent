db = db.getSiblingDB("specialty_coffee");

/**
 * Cria a coleção com validator ou atualiza o validator se ela já existir.
 * Garante que o script possa ser executado múltiplas vezes (idempotente).
 */
function ensureCollection(name, validator) {
  const exists = db.getCollectionNames().includes(name);

  if (!exists) {
    db.createCollection(name, {
      validator,
      validationLevel: "strict",
      validationAction: "error"
    });
    print(`[OK] Coleção '${name}' criada.`);
  } else {
    db.runCommand({
      collMod: name,
      validator,
      validationLevel: "strict",
      validationAction: "error"
    });
    print(`[OK] Validador da coleção '${name}' atualizado.`);
  }
}

// =============================================================================
// 1. COLEÇÃO: users (PF, B2B/PJ e Admin)
// =============================================================================
ensureCollection("users", {
  $jsonSchema: {
    bsonType: "object",
    required: [
      "email",
      "name",
      "passwordHash",
      "role",
      "personType",
      "document",
      "createdAt",
      "updatedAt"
    ],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      email: {
        bsonType: "string",
        pattern: "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$",
        description: "E-mail válido e obrigatório"
      },
      name: {
        bsonType: "string",
        minLength: 2,
        description: "Nome completo do usuário ou responsável"
      },
      passwordHash: {
        bsonType: "string",
        minLength: 20
      },
      role: {
        bsonType: "string",
        enum: ["customer", "b2b", "admin"]
      },
      personType: {
        bsonType: "string",
        enum: ["pf", "pj"],
        description: "Tipo de pessoa para emissão de NF-e e acesso B2B"
      },
      document: {
        bsonType: "string",
        pattern: "^(\\d{11}|\\d{14}|\\d{3}\\.\\d{3}\\.\\d{3}-\\d{2}|\\d{2}\\.\\d{3}\\.\\d{3}/\\d{4}-\\d{2})$",
        description: "CPF (PF) ou CNPJ (PJ)"
      },
      phone: { bsonType: ["string", "null"] },
      avatarUrl: { bsonType: ["string", "null"] },

      b2bProfile: {
        bsonType: ["object", "null"],
        additionalProperties: false,
        required: [
          "companyName",
          "cnpj",
          "segment",
          "approvalStatus",
          "documentsSubmitted",
          "minOrderCents",
          "discountPercent"
        ],
        properties: {
          companyName: { bsonType: "string", minLength: 2 },
          tradeName: { bsonType: ["string", "null"] },
          cnpj: {
            bsonType: "string",
            pattern: "^(\\d{14}|\\d{2}\\.\\d{3}\\.\\d{3}/\\d{4}-\\d{2})$"
          },
          segment: {
            bsonType: "string",
            enum: ["cafeteria", "restaurante", "hotel", "varejo", "empresa", "outro"]
          },
          approvalStatus: {
            bsonType: "string",
            enum: ["pending", "approved", "rejected"]
          },
          documentsSubmitted: { bsonType: "bool" },
          approvedAt: { bsonType: ["date", "null"] },
          minOrderCents: { bsonType: "number", minimum: 0 },
          discountPercent: { bsonType: "number", minimum: 0, maximum: 100 },
          paymentTerms: { bsonType: ["string", "null"] }
        }
      },

      preferences: {
        bsonType: "object",
        additionalProperties: false,
        properties: {
          language: {
            bsonType: "string",
            enum: ["pt-BR", "en-US"]
          },
          currency: {
            bsonType: "string",
            enum: ["BRL", "USD"]
          },
          preferredGrind: {
            bsonType: ["string", "null"],
            enum: ["beans", "filter", "espresso", "french_press", null]
          }
        }
      },

      notificationsConfig: {
        bsonType: "object",
        additionalProperties: false,
        properties: {
          emailEnabled: { bsonType: "bool" },
          marketingEmails: { bsonType: "bool" },
          orderUpdates: { bsonType: "bool" }
        }
      },

      addresses: {
        bsonType: "array",
        items: {
          bsonType: "object",
          required: [
            "_id",
            "label",
            "recipientName",
            "street",
            "number",
            "neighborhood",
            "city",
            "state",
            "zipCode",
            "isDefault"
          ],
          additionalProperties: false,
          properties: {
            _id: { bsonType: "objectId" },
            label: { bsonType: "string", minLength: 1 },
            recipientName: { bsonType: "string", minLength: 2 },
            street: { bsonType: "string", minLength: 1 },
            number: { bsonType: "string", minLength: 1 },
            complement: { bsonType: ["string", "null"] },
            neighborhood: { bsonType: "string", minLength: 1 },
            city: { bsonType: "string", minLength: 1 },
            state: { bsonType: "string", minLength: 2, maxLength: 2 },
            zipCode: {
              bsonType: "string",
              pattern: "^\\d{5}-?\\d{3}$"
            },
            isDefault: { bsonType: "bool" }
          }
        }
      },

      lastLoginAt: { bsonType: ["date", "null"] },
      loginAttempts: { bsonType: "number", minimum: 0 },
      createdAt: { bsonType: "date" },
      updatedAt: { bsonType: "date" },
      deletedAt: { bsonType: ["date", "null"] }
    }
  }
});

db.users.createIndex({ email: 1 }, { unique: true, name: "idx_users_email_unique" });
db.users.createIndex({ document: 1 }, { unique: true, sparse: true, name: "idx_users_document_unique" });
db.users.createIndex({ "b2bProfile.cnpj": 1 }, { unique: true, sparse: true, name: "idx_users_b2b_cnpj_unique" });
db.users.createIndex({ deletedAt: 1 }, { sparse: true, name: "idx_users_deleted_at" });

// =============================================================================
// 2. COLEÇÃO: categories
// =============================================================================
ensureCollection("categories", {
  $jsonSchema: {
    bsonType: "object",
    required: ["name", "slug", "isActive", "createdAt", "updatedAt"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      name: { bsonType: "string", minLength: 2 },
      slug: { bsonType: "string", pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$" },
      description: { bsonType: ["string", "null"] },
      parentId: { bsonType: ["objectId", "null"] },
      isActive: { bsonType: "bool" },
      createdAt: { bsonType: "date" },
      updatedAt: { bsonType: "date" }
    }
  }
});

db.categories.createIndex({ slug: 1 }, { unique: true, name: "idx_categories_slug_unique" });

// =============================================================================
// 3. COLEÇÃO: products
// =============================================================================
ensureCollection("products", {
  $jsonSchema: {
    bsonType: "object",
    required: [
      "name",
      "slug",
      "brand",
      "productType",
      "category",
      "variants",
      "descriptions",
      "b2bCustomizable",
      "subscriptionEligible",
      "isActive",
      "featured",
      "createdAt",
      "updatedAt"
    ],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      name: { bsonType: "string", minLength: 2 },
      slug: { bsonType: "string", pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$" },
      brand: { bsonType: "string", minLength: 1 },
      productType: { bsonType: "string", enum: ["coffee", "accessory"] },

      category: {
        bsonType: "object",
        required: ["_id", "name", "slug"],
        additionalProperties: false,
        properties: {
          _id: { bsonType: "objectId" },
          name: { bsonType: "string" },
          slug: { bsonType: "string" }
        }
      },

      attributes: {
        bsonType: "array",
        items: {
          bsonType: "object",
          required: ["key", "value"],
          additionalProperties: false,
          properties: {
            key: { bsonType: "string", minLength: 1 },
            value: { bsonType: "string", minLength: 1 }
          }
        }
      },

      certifications: {
        bsonType: "array",
        items: { bsonType: "string" }
      },

      roastInfo: {
        bsonType: ["object", "null"],
        additionalProperties: false,
        required: [
          "roastedToOrder",
          "shelfLifeMonths",
          "openConsumptionDaysBeans",
          "openConsumptionDaysGround"
        ],
        properties: {
          roastedToOrder: { bsonType: "bool" },
          shelfLifeMonths: { bsonType: "number", minimum: 1 },
          openConsumptionDaysBeans: { bsonType: "number", minimum: 1 },
          openConsumptionDaysGround: { bsonType: "number", minimum: 1 }
        }
      },

      variants: {
        bsonType: "array",
        minItems: 1,
        items: {
          bsonType: "object",
          required: [
            "_id",
            "sku",
            "label",
            "weightGrams",
            "priceCents",
            "costPriceCents",
            "inventory",
            "shippingDimensions",
            "isActive"
          ],
          additionalProperties: false,
          properties: {
            _id: { bsonType: "objectId" },
            sku: { bsonType: "string", minLength: 3 },
            label: { bsonType: "string", minLength: 1 },
            weightGrams: { bsonType: "number", minimum: 1 },
            grindType: {
              bsonType: ["string", "null"],
              enum: ["beans", "filter", "espresso", "french_press", null]
            },
            priceCents: { bsonType: "number", minimum: 0 },
            b2bPriceCents: { bsonType: ["number", "null"], minimum: 0 },
            b2bMinQuantity: { bsonType: ["number", "null"], minimum: 1 },
            costPriceCents: { bsonType: "number", minimum: 0 },
            inventory: {
              bsonType: "object",
              required: ["quantity", "reserved", "stockStatus"],
              additionalProperties: false,
              properties: {
                quantity: { bsonType: "number", minimum: 0 },
                reserved: { bsonType: "number", minimum: 0 },
                stockStatus: {
                  bsonType: "string",
                  enum: ["in_stock", "low_stock", "out_of_stock"]
                }
              }
            },
            shippingDimensions: {
              bsonType: "object",
              required: ["weightGrams", "heightCm", "widthCm", "lengthCm"],
              additionalProperties: false,
              properties: {
                weightGrams: { bsonType: "number", minimum: 1 },
                heightCm: { bsonType: "number", minimum: 1 },
                widthCm: { bsonType: "number", minimum: 1 },
                lengthCm: { bsonType: "number", minimum: 1 }
              }
            },
            isActive: { bsonType: "bool" }
          }
        }
      },

      media: {
        bsonType: "array",
        items: {
          bsonType: "object",
          required: ["url", "altText", "type", "order"],
          additionalProperties: false,
          properties: {
            url: { bsonType: "string", minLength: 1 },
            thumbnailUrl: { bsonType: ["string", "null"] },
            altText: { bsonType: "string" },
            type: { bsonType: "string", enum: ["main", "detail", "packaging"] },
            order: { bsonType: "number", minimum: 0 }
          }
        }
      },

      descriptions: {
        bsonType: "object",
        required: ["pt_BR"],
        additionalProperties: false,
        properties: {
          pt_BR: { bsonType: "string", minLength: 1 },
          en_US: { bsonType: ["string", "null"] }
        }
      },

      ratingSummary: {
        bsonType: "object",
        required: ["average", "reviewCount", "distribution"],
        additionalProperties: false,
        properties: {
          average: { bsonType: "number", minimum: 0, maximum: 5 },
          reviewCount: { bsonType: "number", minimum: 0 },
          distribution: {
            bsonType: "object",
            required: ["5", "4", "3", "2", "1"],
            additionalProperties: false,
            properties: {
              "5": { bsonType: "number", minimum: 0 },
              "4": { bsonType: "number", minimum: 0 },
              "3": { bsonType: "number", minimum: 0 },
              "2": { bsonType: "number", minimum: 0 },
              "1": { bsonType: "number", minimum: 0 }
            }
          }
        }
      },

      b2bCustomizable: { bsonType: "bool" },
      subscriptionEligible: { bsonType: "bool" },
      isActive: { bsonType: "bool" },
      featured: { bsonType: "bool" },
      createdAt: { bsonType: "date" },
      updatedAt: { bsonType: "date" }
    }
  }
});

db.products.createIndex({ slug: 1 }, { unique: true, name: "idx_products_slug_unique" });
db.products.createIndex({ "variants.sku": 1 }, { unique: true, name: "idx_products_sku_unique" });
db.products.createIndex({ "category._id": 1, isActive: 1 }, { name: "idx_products_category_active" });
db.products.createIndex({ "attributes.key": 1, "attributes.value": 1 }, { name: "idx_products_attributes" });

// =============================================================================
// 4. COLEÇÃO: coupons
// =============================================================================
ensureCollection("coupons", {
  $jsonSchema: {
    bsonType: "object",
    required: [
      "code",
      "description",
      "discountType",
      "discountValue",
      "minOrderCents",
      "firstPurchaseOnly",
      "b2bOnly",
      "usedCount",
      "isActive",
      "validFrom",
      "createdAt",
      "updatedAt"
    ],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      code: { bsonType: "string", pattern: "^[A-Z0-9_-]{3,30}$" },
      description: { bsonType: "string" },
      discountType: {
        bsonType: "string",
        enum: ["percentage", "fixed_cents", "free_shipping"]
      },
      discountValue: { bsonType: "number", minimum: 0 },
      minOrderCents: { bsonType: "number", minimum: 0 },
      firstPurchaseOnly: { bsonType: "bool" },
      b2bOnly: { bsonType: "bool" },
      maxUses: { bsonType: ["number", "null"], minimum: 1 },
      usedCount: { bsonType: "number", minimum: 0 },
      isActive: { bsonType: "bool" },
      validFrom: { bsonType: "date" },
      validUntil: { bsonType: ["date", "null"] },
      createdAt: { bsonType: "date" },
      updatedAt: { bsonType: "date" }
    }
  }
});

db.coupons.createIndex({ code: 1 }, { unique: true, name: "idx_coupons_code_unique" });

// =============================================================================
// 5. COLEÇÃO: carts
// =============================================================================
ensureCollection("carts", {
  $jsonSchema: {
    bsonType: "object",
    required: ["sessionId", "items", "updatedAt", "expiresAt"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      userId: { bsonType: ["objectId", "null"] },
      sessionId: { bsonType: "string", minLength: 1 },
      items: {
        bsonType: "array",
        items: {
          bsonType: "object",
          required: ["productId", "variantId", "quantity", "addedAt"],
          additionalProperties: false,
          properties: {
            productId: { bsonType: "objectId" },
            variantId: { bsonType: "objectId" },
            quantity: { bsonType: "number", minimum: 1 },
            addedAt: { bsonType: "date" }
          }
        }
      },
      couponCode: { bsonType: ["string", "null"] },
      updatedAt: { bsonType: "date" },
      expiresAt: { bsonType: "date" }
    }
  }
});

db.carts.createIndex({ userId: 1 }, { name: "idx_carts_user_id" });
db.carts.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0, name: "idx_carts_ttl" });

// =============================================================================
// 6. COLEÇÃO: orders (Entrega Nacional, Retirada em Loja, NF-e e B2B)
// =============================================================================
ensureCollection("orders", {
  $jsonSchema: {
    bsonType: "object",
    required: [
      "orderNumber",
      "userId",
      "orderChannel",
      "status",
      "paymentStatus",
      "deliveryMethod",
      "invoice",
      "lineItems",
      "subtotalCents",
      "discountCents",
      "shippingCostCents",
      "grandTotalCents",
      "createdAt",
      "updatedAt"
    ],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      orderNumber: { bsonType: "string", minLength: 5 },
      userId: { bsonType: "objectId" },
      orderChannel: { bsonType: "string", enum: ["b2c", "b2b"] },
      status: {
        bsonType: "string",
        enum: [
          "pending_payment",
          "confirmed",
          "preparing",
          "ready_for_pickup",
          "shipped",
          "delivered",
          "cancelled"
        ]
      },
      paymentStatus: {
        bsonType: "string",
        enum: ["pending", "paid", "failed", "refunded"]
      },
      deliveryMethod: {
        bsonType: "string",
        enum: ["shipping", "store_pickup"]
      },

      shippingAddress: {
        bsonType: ["object", "null"],
        additionalProperties: false,
        required: [
          "recipientName",
          "street",
          "number",
          "neighborhood",
          "city",
          "state",
          "zipCode"
        ],
        properties: {
          recipientName: { bsonType: "string", minLength: 2 },
          street: { bsonType: "string", minLength: 1 },
          number: { bsonType: "string", minLength: 1 },
          complement: { bsonType: ["string", "null"] },
          neighborhood: { bsonType: "string", minLength: 1 },
          city: { bsonType: "string", minLength: 1 },
          state: { bsonType: "string", minLength: 2, maxLength: 2 },
          zipCode: { bsonType: "string", pattern: "^\\d{5}-?\\d{3}$" }
        }
      },

      shipping: {
        bsonType: ["object", "null"],
        additionalProperties: false,
        required: [
          "carrier",
          "estimatedBusinessDaysMin",
          "estimatedBusinessDaysMax",
          "totalWeightGrams",
          "isFreeShipping",
          "costCents"
        ],
        properties: {
          carrier: { bsonType: "string", minLength: 1 },
          trackingCode: { bsonType: ["string", "null"] },
          estimatedBusinessDaysMin: { bsonType: "number", minimum: 1 },
          estimatedBusinessDaysMax: { bsonType: "number", minimum: 1 },
          totalWeightGrams: { bsonType: "number", minimum: 1 },
          isFreeShipping: { bsonType: "bool" },
          costCents: { bsonType: "number", minimum: 0 }
        }
      },

      pickupDetails: {
        bsonType: ["object", "null"],
        additionalProperties: false,
        required: [
          "storeName",
          "storeAddress",
          "estimatedBusinessDaysMin",
          "estimatedBusinessDaysMax"
        ],
        properties: {
          storeName: { bsonType: "string", minLength: 1 },
          storeAddress: { bsonType: "string", minLength: 1 },
          estimatedBusinessDaysMin: { bsonType: "number", minimum: 1 },
          estimatedBusinessDaysMax: { bsonType: "number", minimum: 1 },
          readyForPickupAt: { bsonType: ["date", "null"] },
          pickedUpAt: { bsonType: ["date", "null"] }
        }
      },

      invoice: {
        bsonType: "object",
        required: ["status", "recipientDocument"],
        additionalProperties: false,
        properties: {
          status: { bsonType: "string", enum: ["pending", "issued", "cancelled"] },
          number: { bsonType: ["string", "null"] },
          accessKey: { bsonType: ["string", "null"] },
          recipientDocument: { bsonType: "string", minLength: 11 },
          pdfUrl: { bsonType: ["string", "null"] },
          issuedAt: { bsonType: ["date", "null"] }
        }
      },

      lineItems: {
        bsonType: "array",
        minItems: 1,
        items: {
          bsonType: "object",
          required: [
            "productId",
            "variantId",
            "sku",
            "productName",
            "variantLabel",
            "quantity",
            "unitPriceCents",
            "subtotalCents"
          ],
          additionalProperties: false,
          properties: {
            productId: { bsonType: "objectId" },
            variantId: { bsonType: "objectId" },
            sku: { bsonType: "string" },
            productName: { bsonType: "string" },
            variantLabel: { bsonType: "string" },
            quantity: { bsonType: "number", minimum: 1 },
            unitPriceCents: { bsonType: "number", minimum: 0 },
            subtotalCents: { bsonType: "number", minimum: 0 }
          }
        }
      },

      couponCode: { bsonType: ["string", "null"] },
      subtotalCents: { bsonType: "number", minimum: 0 },
      discountCents: { bsonType: "number", minimum: 0 },
      shippingCostCents: { bsonType: "number", minimum: 0 },
      grandTotalCents: { bsonType: "number", minimum: 0 },

      cancellationReason: { bsonType: ["string", "null"] },
      paidAt: { bsonType: ["date", "null"] },
      shippedAt: { bsonType: ["date", "null"] },
      deliveredAt: { bsonType: ["date", "null"] },
      cancelledAt: { bsonType: ["date", "null"] },
      createdAt: { bsonType: "date" },
      updatedAt: { bsonType: "date" }
    }
  }
});

db.orders.createIndex({ orderNumber: 1 }, { unique: true, name: "idx_orders_number_unique" });
db.orders.createIndex({ userId: 1, createdAt: -1 }, { name: "idx_orders_user_created" });
db.orders.createIndex({ status: 1, createdAt: -1 }, { name: "idx_orders_status_created" });

// =============================================================================
// 7. COLEÇÃO: payments (Pix, Boleto e Cartão até 6x sem juros)
// =============================================================================
ensureCollection("payments", {
  $jsonSchema: {
    bsonType: "object",
    required: [
      "orderId",
      "userId",
      "method",
      "gateway",
      "status",
      "amountCents",
      "installments",
      "transactionId",
      "createdAt",
      "updatedAt"
    ],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      orderId: { bsonType: "objectId" },
      userId: { bsonType: "objectId" },
      method: { bsonType: "string", enum: ["credit_card", "pix", "boleto"] },
      gateway: { bsonType: "string", minLength: 1 },
      status: {
        bsonType: "string",
        enum: ["pending", "completed", "failed", "refunded"]
      },
      amountCents: { bsonType: "number", minimum: 0 },
      installments: { bsonType: "number", minimum: 1, maximum: 6 },
      cardBrand: {
        bsonType: ["string", "null"],
        enum: ["visa", "mastercard", "elo", "amex", null]
      },
      cardLast4: {
        bsonType: ["string", "null"],
        pattern: "^\\d{4}$"
      },
      transactionId: { bsonType: "string", minLength: 3 },
      rawResponse: { bsonType: "object" },
      paidAt: { bsonType: ["date", "null"] },
      expiresAt: { bsonType: ["date", "null"] },
      createdAt: { bsonType: "date" },
      updatedAt: { bsonType: "date" }
    }
  }
});

db.payments.createIndex({ orderId: 1 }, { name: "idx_payments_order_id" });
db.payments.createIndex({ transactionId: 1 }, { unique: true, sparse: true, name: "idx_payments_transaction_unique" });

// =============================================================================
// 8. COLEÇÃO: returns (Trocas, Devoluções e Direito de Arrependimento)
// =============================================================================
ensureCollection("returns", {
  $jsonSchema: {
    bsonType: "object",
    required: [
      "returnNumber",
      "orderId",
      "userId",
      "type",
      "resolution",
      "status",
      "reason",
      "items",
      "returnShippingPaidByStore",
      "refundAmountCents",
      "requestedAt",
      "createdAt",
      "updatedAt"
    ],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      returnNumber: { bsonType: "string", minLength: 5 },
      orderId: { bsonType: "objectId" },
      userId: { bsonType: "objectId" },
      type: { bsonType: "string", enum: ["regret", "defect"] },
      resolution: { bsonType: "string", enum: ["refund", "exchange"] },
      status: {
        bsonType: "string",
        enum: ["requested", "analyzing", "approved", "rejected", "completed"]
      },
      reason: { bsonType: "string", minLength: 3 },
      photoUrls: {
        bsonType: "array",
        items: { bsonType: "string" }
      },
      items: {
        bsonType: "array",
        minItems: 1,
        items: {
          bsonType: "object",
          required: ["productId", "variantId", "sku", "quantity"],
          additionalProperties: false,
          properties: {
            productId: { bsonType: "objectId" },
            variantId: { bsonType: "objectId" },
            sku: { bsonType: "string" },
            quantity: { bsonType: "number", minimum: 1 }
          }
        }
      },
      returnShippingPaidByStore: { bsonType: "bool" },
      refundAmountCents: { bsonType: "number", minimum: 0 },
      requestedAt: { bsonType: "date" },
      analyzedAt: { bsonType: ["date", "null"] },
      completedAt: { bsonType: ["date", "null"] },
      createdAt: { bsonType: "date" },
      updatedAt: { bsonType: "date" }
    }
  }
});

db.returns.createIndex({ returnNumber: 1 }, { unique: true, name: "idx_returns_number_unique" });
db.returns.createIndex({ orderId: 1 }, { name: "idx_returns_order_id" });
db.returns.createIndex({ userId: 1, createdAt: -1 }, { name: "idx_returns_user_created" });

// =============================================================================
// 9. COLEÇÃO: courses (Cursos de Barista, Extração e Sensorial)
// =============================================================================
ensureCollection("courses", {
  $jsonSchema: {
    bsonType: "object",
    required: [
      "title",
      "slug",
      "category",
      "description",
      "instructor",
      "location",
      "scheduledAt",
      "durationHours",
      "priceCents",
      "maxSpots",
      "enrolledCount",
      "isActive",
      "createdAt",
      "updatedAt"
    ],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      title: { bsonType: "string", minLength: 3 },
      slug: { bsonType: "string", pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$" },
      category: { bsonType: "string", enum: ["barista", "extraction", "sensory"] },
      description: { bsonType: "string", minLength: 5 },
      instructor: { bsonType: "string", minLength: 2 },
      location: { bsonType: "string", minLength: 2 },
      scheduledAt: { bsonType: "date" },
      durationHours: { bsonType: "number", minimum: 1 },
      priceCents: { bsonType: "number", minimum: 0 },
      maxSpots: { bsonType: "number", minimum: 1 },
      enrolledCount: { bsonType: "number", minimum: 0 },
      isActive: { bsonType: "bool" },
      createdAt: { bsonType: "date" },
      updatedAt: { bsonType: "date" }
    }
  }
});

db.courses.createIndex({ slug: 1 }, { unique: true, name: "idx_courses_slug_unique" });
db.courses.createIndex({ scheduledAt: 1, isActive: 1 }, { name: "idx_courses_schedule_active" });

// =============================================================================
// 10. COLEÇÃO: bookings (Visitas à Torrefação e Inscrições em Cursos)
// =============================================================================
ensureCollection("bookings", {
  $jsonSchema: {
    bsonType: "object",
    required: [
      "type",
      "visitorName",
      "visitorEmail",
      "visitorPhone",
      "participantsCount",
      "scheduledDate",
      "status",
      "createdAt",
      "updatedAt"
    ],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      userId: { bsonType: ["objectId", "null"] },
      type: { bsonType: "string", enum: ["roastery_visit", "course_enrollment"] },
      courseId: { bsonType: ["objectId", "null"] },
      visitorName: { bsonType: "string", minLength: 2 },
      visitorEmail: {
        bsonType: "string",
        pattern: "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$"
      },
      visitorPhone: { bsonType: "string", minLength: 8 },
      participantsCount: { bsonType: "number", minimum: 1 },
      scheduledDate: { bsonType: "date" },
      status: {
        bsonType: "string",
        enum: ["pending", "confirmed", "cancelled", "completed"]
      },
      notes: { bsonType: ["string", "null"] },
      createdAt: { bsonType: "date" },
      updatedAt: { bsonType: "date" }
    }
  }
});

db.bookings.createIndex({ type: 1, scheduledDate: 1 }, { name: "idx_bookings_type_date" });
db.bookings.createIndex({ userId: 1 }, { sparse: true, name: "idx_bookings_user_id" });
db.bookings.createIndex({ courseId: 1 }, { sparse: true, name: "idx_bookings_course_id" });

// =============================================================================
// 11. COLEÇÃO: reviews
// =============================================================================
ensureCollection("reviews", {
  $jsonSchema: {
    bsonType: "object",
    required: [
      "userId",
      "productId",
      "orderId",
      "rating",
      "comment",
      "likesCount",
      "verifiedPurchase",
      "isActive",
      "createdAt"
    ],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      userId: { bsonType: "objectId" },
      productId: { bsonType: "objectId" },
      orderId: { bsonType: "objectId" },
      rating: { bsonType: "number", minimum: 1, maximum: 5 },
      comment: { bsonType: "string", minLength: 1 },
      tags: { bsonType: "array", items: { bsonType: "string" } },
      likesCount: { bsonType: "number", minimum: 0 },
      verifiedPurchase: { bsonType: "bool" },
      isActive: { bsonType: "bool" },
      createdAt: { bsonType: "date" }
    }
  }
});

db.reviews.createIndex({ productId: 1, createdAt: -1 }, { name: "idx_reviews_product_created" });
db.reviews.createIndex({ userId: 1, productId: 1 }, { unique: true, name: "idx_reviews_user_product_unique" });

// =============================================================================
// 12. COLEÇÃO: notifications
// =============================================================================
ensureCollection("notifications", {
  $jsonSchema: {
    bsonType: "object",
    required: ["userId", "type", "title", "body", "read", "createdAt"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      userId: { bsonType: "objectId" },
      type: {
        bsonType: "string",
        enum: ["order", "payment", "shipping", "pickup", "return", "b2b", "marketing"]
      },
      title: { bsonType: "string", minLength: 1 },
      body: { bsonType: "string", minLength: 1 },
      payload: { bsonType: ["object", "null"] },
      read: { bsonType: "bool" },
      createdAt: { bsonType: "date" }
    }
  }
});

db.notifications.createIndex({ userId: 1, read: 1, createdAt: -1 }, { name: "idx_notifications_user_read" });

// =============================================================================
// 13. COLEÇÃO: logs (expiração automática em 90 dias)
// =============================================================================
ensureCollection("logs", {
  $jsonSchema: {
    bsonType: "object",
    required: ["action", "createdAt"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      userId: { bsonType: ["objectId", "null"] },
      action: { bsonType: "string", minLength: 1 },
      details: { bsonType: ["object", "null"] },
      createdAt: { bsonType: "date" }
    }
  }
});

db.logs.createIndex({ createdAt: 1 }, { expireAfterSeconds: 7776000, name: "idx_logs_ttl_90d" });

print("[DONE] Inicialização do banco 'specialty_coffee' concluída com sucesso (13 coleções).");


// =============================================================================
// 2. COLEÇÃO: categories
// =============================================================================
ensureCollection("categories", {
  $jsonSchema: {
    bsonType: "object",
    required: ["name", "slug", "isActive", "createdAt", "updatedAt"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      name: { bsonType: "string", minLength: 2 },
      slug: { bsonType: "string", pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$" },
      description: { bsonType: ["string", "null"] },
      parentId: { bsonType: ["objectId", "null"] },
      isActive: { bsonType: "bool" },
      createdAt: { bsonType: "date" },
      updatedAt: { bsonType: "date" }
    }
  }
});

db.categories.createIndex({ slug: 1 }, { unique: true, name: "idx_categories_slug_unique" });

// =============================================================================
// 3. COLEÇÃO: products
// =============================================================================
ensureCollection("products", {
  $jsonSchema: {
    bsonType: "object",
    required: [
      "name",
      "slug",
      "brand",
      "productType",
      "category",
      "variants",
      "descriptions",
      "b2bCustomizable",
      "subscriptionEligible",
      "isActive",
      "featured",
      "createdAt",
      "updatedAt"
    ],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      name: { bsonType: "string", minLength: 2 },
      slug: { bsonType: "string", pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$" },
      brand: { bsonType: "string", minLength: 1 },
      productType: { bsonType: "string", enum: ["coffee", "accessory"] },

      category: {
        bsonType: "object",
        required: ["_id", "name", "slug"],
        additionalProperties: false,
        properties: {
          _id: { bsonType: "objectId" },
          name: { bsonType: "string" },
          slug: { bsonType: "string" }
        }
      },

      attributes: {
        bsonType: "array",
        items: {
          bsonType: "object",
          required: ["key", "value"],
          additionalProperties: false,
          properties: {
            key: { bsonType: "string", minLength: 1 },
            value: { bsonType: "string", minLength: 1 }
          }
        }
      },

      certifications: {
        bsonType: "array",
        items: { bsonType: "string" }
      },

      roastInfo: {
        bsonType: ["object", "null"],
        additionalProperties: false,
        required: [
          "roastedToOrder",
          "shelfLifeMonths",
          "openConsumptionDaysBeans",
          "openConsumptionDaysGround"
        ],
        properties: {
          roastedToOrder: { bsonType: "bool" },
          shelfLifeMonths: { bsonType: "number", minimum: 1 },
          openConsumptionDaysBeans: { bsonType: "number", minimum: 1 },
          openConsumptionDaysGround: { bsonType: "number", minimum: 1 }
        }
      },

      variants: {
        bsonType: "array",
        minItems: 1,
        items: {
          bsonType: "object",
          required: [
            "_id",
            "sku",
            "label",
            "weightGrams",
            "priceCents",
            "costPriceCents",
            "inventory",
            "shippingDimensions",
            "isActive"
          ],
          additionalProperties: false,
          properties: {
            _id: { bsonType: "objectId" },
            sku: { bsonType: "string", minLength: 3 },
            label: { bsonType: "string", minLength: 1 },
            weightGrams: { bsonType: "number", minimum: 1 },
            grindType: {
              bsonType: ["string", "null"],
              enum: ["beans", "filter", "espresso", "french_press", null]
            },
            priceCents: { bsonType: "number", minimum: 0 },
            b2bPriceCents: { bsonType: ["number", "null"], minimum: 0 },
            b2bMinQuantity: { bsonType: ["number", "null"], minimum: 1 },
            costPriceCents: { bsonType: "number", minimum: 0 },
            inventory: {
              bsonType: "object",
              required: ["quantity", "reserved", "stockStatus"],
              additionalProperties: false,
              properties: {
                quantity: { bsonType: "number", minimum: 0 },
                reserved: { bsonType: "number", minimum: 0 },
                stockStatus: {
                  bsonType: "string",
                  enum: ["in_stock", "low_stock", "out_of_stock"]
                }
              }
            },
            shippingDimensions: {
              bsonType: "object",
              required: ["weightGrams", "heightCm", "widthCm", "lengthCm"],
              additionalProperties: false,
              properties: {
                weightGrams: { bsonType: "number", minimum: 1 },
                heightCm: { bsonType: "number", minimum: 1 },
                widthCm: { bsonType: "number", minimum: 1 },
                lengthCm: { bsonType: "number", minimum: 1 }
              }
            },
            isActive: { bsonType: "bool" }
          }
        }
      },

      media: {
        bsonType: "array",
        items: {
          bsonType: "object",
          required: ["url", "altText", "type", "order"],
          additionalProperties: false,
          properties: {
            url: { bsonType: "string", minLength: 1 },
            thumbnailUrl: { bsonType: ["string", "null"] },
            altText: { bsonType: "string" },
            type: { bsonType: "string", enum: ["main", "detail", "packaging"] },
            order: { bsonType: "number", minimum: 0 }
          }
        }
      },

      descriptions: {
        bsonType: "object",
        required: ["pt_BR"],
        additionalProperties: false,
        properties: {
          pt_BR: { bsonType: "string", minLength: 1 },
          en_US: { bsonType: ["string", "null"] }
        }
      },

      ratingSummary: {
        bsonType: "object",
        required: ["average", "reviewCount", "distribution"],
        additionalProperties: false,
        properties: {
          average: { bsonType: "number", minimum: 0, maximum: 5 },
          reviewCount: { bsonType: "number", minimum: 0 },
          distribution: {
            bsonType: "object",
            required: ["5", "4", "3", "2", "1"],
            additionalProperties: false,
            properties: {
              "5": { bsonType: "number", minimum: 0 },
              "4": { bsonType: "number", minimum: 0 },
              "3": { bsonType: "number", minimum: 0 },
              "2": { bsonType: "number", minimum: 0 },
              "1": { bsonType: "number", minimum: 0 }
            }
          }
        }
      },

      b2bCustomizable: { bsonType: "bool" },
      subscriptionEligible: { bsonType: "bool" },
      isActive: { bsonType: "bool" },
      featured: { bsonType: "bool" },
      createdAt: { bsonType: "date" },
      updatedAt: { bsonType: "date" }
    }
  }
});

db.products.createIndex({ slug: 1 }, { unique: true, name: "idx_products_slug_unique" });
db.products.createIndex({ "variants.sku": 1 }, { unique: true, name: "idx_products_sku_unique" });
db.products.createIndex({ "category._id": 1, isActive: 1 }, { name: "idx_products_category_active" });
db.products.createIndex({ "attributes.key": 1, "attributes.value": 1 }, { name: "idx_products_attributes" });

// =============================================================================
// 4. COLEÇÃO: coupons
// =============================================================================
ensureCollection("coupons", {
  $jsonSchema: {
    bsonType: "object",
    required: [
      "code",
      "description",
      "discountType",
      "discountValue",
      "minOrderCents",
      "firstPurchaseOnly",
      "b2bOnly",
      "usedCount",
      "isActive",
      "validFrom",
      "createdAt",
      "updatedAt"
    ],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      code: { bsonType: "string", pattern: "^[A-Z0-9_-]{3,30}$" },
      description: { bsonType: "string" },
      discountType: {
        bsonType: "string",
        enum: ["percentage", "fixed_cents", "free_shipping"]
      },
      discountValue: { bsonType: "number", minimum: 0 },
      minOrderCents: { bsonType: "number", minimum: 0 },
      firstPurchaseOnly: { bsonType: "bool" },
      b2bOnly: { bsonType: "bool" },
      maxUses: { bsonType: ["number", "null"], minimum: 1 },
      usedCount: { bsonType: "number", minimum: 0 },
      isActive: { bsonType: "bool" },
      validFrom: { bsonType: "date" },
      validUntil: { bsonType: ["date", "null"] },
      createdAt: { bsonType: "date" },
      updatedAt: { bsonType: "date" }
    }
  }
});

db.coupons.createIndex({ code: 1 }, { unique: true, name: "idx_coupons_code_unique" });

// =============================================================================
// 5. COLEÇÃO: carts
// =============================================================================
ensureCollection("carts", {
  $jsonSchema: {
    bsonType: "object",
    required: ["sessionId", "items", "updatedAt", "expiresAt"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      userId: { bsonType: ["objectId", "null"] },
      sessionId: { bsonType: "string", minLength: 1 },
      items: {
        bsonType: "array",
        items: {
          bsonType: "object",
          required: ["productId", "variantId", "quantity", "addedAt"],
          additionalProperties: false,
          properties: {
            productId: { bsonType: "objectId" },
            variantId: { bsonType: "objectId" },
            quantity: { bsonType: "number", minimum: 1 },
            addedAt: { bsonType: "date" }
          }
        }
      },
      couponCode: { bsonType: ["string", "null"] },
      updatedAt: { bsonType: "date" },
      expiresAt: { bsonType: "date" }
    }
  }
});

db.carts.createIndex({ userId: 1 }, { name: "idx_carts_user_id" });
db.carts.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0, name: "idx_carts_ttl" });

// =============================================================================
// 6. COLEÇÃO: orders (Entrega Nacional, Retirada em Loja, NF-e e B2B)
// =============================================================================
ensureCollection("orders", {
  $jsonSchema: {
    bsonType: "object",
    required: [
      "orderNumber",
      "userId",
      "orderChannel",
      "status",
      "paymentStatus",
      "deliveryMethod",
      "invoice",
      "lineItems",
      "subtotalCents",
      "discountCents",
      "shippingCostCents",
      "grandTotalCents",
      "createdAt",
      "updatedAt"
    ],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      orderNumber: { bsonType: "string", minLength: 5 },
      userId: { bsonType: "objectId" },
      orderChannel: { bsonType: "string", enum: ["b2c", "b2b"] },
      status: {
        bsonType: "string",
        enum: [
          "pending_payment",
          "confirmed",
          "preparing",
          "ready_for_pickup",
          "shipped",
          "delivered",
          "cancelled"
        ]
      },
      paymentStatus: {
        bsonType: "string",
        enum: ["pending", "paid", "failed", "refunded"]
      },
      deliveryMethod: {
        bsonType: "string",
        enum: ["shipping", "store_pickup"]
      },

      shippingAddress: {
        bsonType: ["object", "null"],
        additionalProperties: false,
        required: [
          "recipientName",
          "street",
          "number",
          "neighborhood",
          "city",
          "state",
          "zipCode"
        ],
        properties: {
          recipientName: { bsonType: "string", minLength: 2 },
          street: { bsonType: "string", minLength: 1 },
          number: { bsonType: "string", minLength: 1 },
          complement: { bsonType: ["string", "null"] },
          neighborhood: { bsonType: "string", minLength: 1 },
          city: { bsonType: "string", minLength: 1 },
          state: { bsonType: "string", minLength: 2, maxLength: 2 },
          zipCode: { bsonType: "string", pattern: "^\\d{5}-?\\d{3}$" }
        }
      },

      shipping: {
        bsonType: ["object", "null"],
        additionalProperties: false,
        required: [
          "carrier",
          "estimatedBusinessDaysMin",
          "estimatedBusinessDaysMax",
          "totalWeightGrams",
          "isFreeShipping",
          "costCents"
        ],
        properties: {
          carrier: { bsonType: "string", minLength: 1 },
          trackingCode: { bsonType: ["string", "null"] },
          estimatedBusinessDaysMin: { bsonType: "number", minimum: 1 },
          estimatedBusinessDaysMax: { bsonType: "number", minimum: 1 },
          totalWeightGrams: { bsonType: "number", minimum: 1 },
          isFreeShipping: { bsonType: "bool" },
          costCents: { bsonType: "number", minimum: 0 }
        }
      },

      pickupDetails: {
        bsonType: ["object", "null"],
        additionalProperties: false,
        required: [
          "storeName",
          "storeAddress",
          "estimatedBusinessDaysMin",
          "estimatedBusinessDaysMax"
        ],
        properties: {
          storeName: { bsonType: "string", minLength: 1 },
          storeAddress: { bsonType: "string", minLength: 1 },
          estimatedBusinessDaysMin: { bsonType: "number", minimum: 1 },
          estimatedBusinessDaysMax: { bsonType: "number", minimum: 1 },
          readyForPickupAt: { bsonType: ["date", "null"] },
          pickedUpAt: { bsonType: ["date", "null"] }
        }
      },

      invoice: {
        bsonType: "object",
        required: ["status", "recipientDocument"],
        additionalProperties: false,
        properties: {
          status: { bsonType: "string", enum: ["pending", "issued", "cancelled"] },
          number: { bsonType: ["string", "null"] },
          accessKey: { bsonType: ["string", "null"] },
          recipientDocument: { bsonType: "string", minLength: 11 },
          pdfUrl: { bsonType: ["string", "null"] },
          issuedAt: { bsonType: ["date", "null"] }
        }
      },

      lineItems: {
        bsonType: "array",
        minItems: 1,
        items: {
          bsonType: "object",
          required: [
            "productId",
            "variantId",
            "sku",
            "productName",
            "variantLabel",
            "quantity",
            "unitPriceCents",
            "subtotalCents"
          ],
          additionalProperties: false,
          properties: {
            productId: { bsonType: "objectId" },
            variantId: { bsonType: "objectId" },
            sku: { bsonType: "string" },
            productName: { bsonType: "string" },
            variantLabel: { bsonType: "string" },
            quantity: { bsonType: "number", minimum: 1 },
            unitPriceCents: { bsonType: "number", minimum: 0 },
            subtotalCents: { bsonType: "number", minimum: 0 }
          }
        }
      },

      couponCode: { bsonType: ["string", "null"] },
      subtotalCents: { bsonType: "number", minimum: 0 },
      discountCents: { bsonType: "number", minimum: 0 },
      shippingCostCents: { bsonType: "number", minimum: 0 },
      grandTotalCents: { bsonType: "number", minimum: 0 },

      cancellationReason: { bsonType: ["string", "null"] },
      paidAt: { bsonType: ["date", "null"] },
      shippedAt: { bsonType: ["date", "null"] },
      deliveredAt: { bsonType: ["date", "null"] },
      cancelledAt: { bsonType: ["date", "null"] },
      createdAt: { bsonType: "date" },
      updatedAt: { bsonType: "date" }
    }
  }
});

db.orders.createIndex({ orderNumber: 1 }, { unique: true, name: "idx_orders_number_unique" });
db.orders.createIndex({ userId: 1, createdAt: -1 }, { name: "idx_orders_user_created" });
db.orders.createIndex({ status: 1, createdAt: -1 }, { name: "idx_orders_status_created" });

// =============================================================================
// 7. COLEÇÃO: payments (Pix, Boleto e Cartão até 6x sem juros)
// =============================================================================
ensureCollection("payments", {
  $jsonSchema: {
    bsonType: "object",
    required: [
      "orderId",
      "userId",
      "method",
      "gateway",
      "status",
      "amountCents",
      "installments",
      "transactionId",
      "createdAt",
      "updatedAt"
    ],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      orderId: { bsonType: "objectId" },
      userId: { bsonType: "objectId" },
      method: { bsonType: "string", enum: ["credit_card", "pix", "boleto"] },
      gateway: { bsonType: "string", minLength: 1 },
      status: {
        bsonType: "string",
        enum: ["pending", "completed", "failed", "refunded"]
      },
      amountCents: { bsonType: "number", minimum: 0 },
      installments: { bsonType: "number", minimum: 1, maximum: 6 },
      cardBrand: {
        bsonType: ["string", "null"],
        enum: ["visa", "mastercard", "elo", "amex", null]
      },
      cardLast4: {
        bsonType: ["string", "null"],
        pattern: "^\\d{4}$"
      },
      transactionId: { bsonType: "string", minLength: 3 },
      rawResponse: { bsonType: "object" },
      paidAt: { bsonType: ["date", "null"] },
      expiresAt: { bsonType: ["date", "null"] },
      createdAt: { bsonType: "date" },
      updatedAt: { bsonType: "date" }
    }
  }
});

db.payments.createIndex({ orderId: 1 }, { name: "idx_payments_order_id" });
db.payments.createIndex({ transactionId: 1 }, { unique: true, sparse: true, name: "idx_payments_transaction_unique" });

// =============================================================================
// 8. COLEÇÃO: returns (Trocas, Devoluções e Direito de Arrependimento)
// =============================================================================
ensureCollection("returns", {
  $jsonSchema: {
    bsonType: "object",
    required: [
      "returnNumber",
      "orderId",
      "userId",
      "type",
      "resolution",
      "status",
      "reason",
      "items",
      "returnShippingPaidByStore",
      "refundAmountCents",
      "requestedAt",
      "createdAt",
      "updatedAt"
    ],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      returnNumber: { bsonType: "string", minLength: 5 },
      orderId: { bsonType: "objectId" },
      userId: { bsonType: "objectId" },
      type: { bsonType: "string", enum: ["regret", "defect"] },
      resolution: { bsonType: "string", enum: ["refund", "exchange"] },
      status: {
        bsonType: "string",
        enum: ["requested", "analyzing", "approved", "rejected", "completed"]
      },
      reason: { bsonType: "string", minLength: 3 },
      photoUrls: {
        bsonType: "array",
        items: { bsonType: "string" }
      },
      items: {
        bsonType: "array",
        minItems: 1,
        items: {
          bsonType: "object",
          required: ["productId", "variantId", "sku", "quantity"],
          additionalProperties: false,
          properties: {
            productId: { bsonType: "objectId" },
            variantId: { bsonType: "objectId" },
            sku: { bsonType: "string" },
            quantity: { bsonType: "number", minimum: 1 }
          }
        }
      },
      returnShippingPaidByStore: { bsonType: "bool" },
      refundAmountCents: { bsonType: "number", minimum: 0 },
      requestedAt: { bsonType: "date" },
      analyzedAt: { bsonType: ["date", "null"] },
      completedAt: { bsonType: ["date", "null"] },
      createdAt: { bsonType: "date" },
      updatedAt: { bsonType: "date" }
    }
  }
});

db.returns.createIndex({ returnNumber: 1 }, { unique: true, name: "idx_returns_number_unique" });
db.returns.createIndex({ orderId: 1 }, { name: "idx_returns_order_id" });
db.returns.createIndex({ userId: 1, createdAt: -1 }, { name: "idx_returns_user_created" });

// =============================================================================
// 9. COLEÇÃO: courses (Cursos de Barista, Extração e Sensorial)
// =============================================================================
ensureCollection("courses", {
  $jsonSchema: {
    bsonType: "object",
    required: [
      "title",
      "slug",
      "category",
      "description",
      "instructor",
      "location",
      "scheduledAt",
      "durationHours",
      "priceCents",
      "maxSpots",
      "enrolledCount",
      "isActive",
      "createdAt",
      "updatedAt"
    ],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      title: { bsonType: "string", minLength: 3 },
      slug: { bsonType: "string", pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$" },
      category: { bsonType: "string", enum: ["barista", "extraction", "sensory"] },
      description: { bsonType: "string", minLength: 5 },
      instructor: { bsonType: "string", minLength: 2 },
      location: { bsonType: "string", minLength: 2 },
      scheduledAt: { bsonType: "date" },
      durationHours: { bsonType: "number", minimum: 1 },
      priceCents: { bsonType: "number", minimum: 0 },
      maxSpots: { bsonType: "number", minimum: 1 },
      enrolledCount: { bsonType: "number", minimum: 0 },
      isActive: { bsonType: "bool" },
      createdAt: { bsonType: "date" },
      updatedAt: { bsonType: "date" }
    }
  }
});

db.courses.createIndex({ slug: 1 }, { unique: true, name: "idx_courses_slug_unique" });
db.courses.createIndex({ scheduledAt: 1, isActive: 1 }, { name: "idx_courses_schedule_active" });

// =============================================================================
// 10. COLEÇÃO: bookings (Visitas à Torrefação e Inscrições em Cursos)
// =============================================================================
ensureCollection("bookings", {
  $jsonSchema: {
    bsonType: "object",
    required: [
      "type",
      "visitorName",
      "visitorEmail",
      "visitorPhone",
      "participantsCount",
      "scheduledDate",
      "status",
      "createdAt",
      "updatedAt"
    ],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      userId: { bsonType: ["objectId", "null"] },
      type: { bsonType: "string", enum: ["roastery_visit", "course_enrollment"] },
      courseId: { bsonType: ["objectId", "null"] },
      visitorName: { bsonType: "string", minLength: 2 },
      visitorEmail: {
        bsonType: "string",
        pattern: "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$"
      },
      visitorPhone: { bsonType: "string", minLength: 8 },
      participantsCount: { bsonType: "number", minimum: 1 },
      scheduledDate: { bsonType: "date" },
      status: {
        bsonType: "string",
        enum: ["pending", "confirmed", "cancelled", "completed"]
      },
      notes: { bsonType: ["string", "null"] },
      createdAt: { bsonType: "date" },
      updatedAt: { bsonType: "date" }
    }
  }
});

db.bookings.createIndex({ type: 1, scheduledDate: 1 }, { name: "idx_bookings_type_date" });
db.bookings.createIndex({ userId: 1 }, { sparse: true, name: "idx_bookings_user_id" });
db.bookings.createIndex({ courseId: 1 }, { sparse: true, name: "idx_bookings_course_id" });

// =============================================================================
// 11. COLEÇÃO: reviews
// =============================================================================
ensureCollection("reviews", {
  $jsonSchema: {
    bsonType: "object",
    required: [
      "userId",
      "productId",
      "orderId",
      "rating",
      "comment",
      "likesCount",
      "verifiedPurchase",
      "isActive",
      "createdAt"
    ],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      userId: { bsonType: "objectId" },
      productId: { bsonType: "objectId" },
      orderId: { bsonType: "objectId" },
      rating: { bsonType: "number", minimum: 1, maximum: 5 },
      comment: { bsonType: "string", minLength: 1 },
      tags: { bsonType: "array", items: { bsonType: "string" } },
      likesCount: { bsonType: "number", minimum: 0 },
      verifiedPurchase: { bsonType: "bool" },
      isActive: { bsonType: "bool" },
      createdAt: { bsonType: "date" }
    }
  }
});

db.reviews.createIndex({ productId: 1, createdAt: -1 }, { name: "idx_reviews_product_created" });
db.reviews.createIndex({ userId: 1, productId: 1 }, { unique: true, name: "idx_reviews_user_product_unique" });

// =============================================================================
// 12. COLEÇÃO: notifications
// =============================================================================
ensureCollection("notifications", {
  $jsonSchema: {
    bsonType: "object",
    required: ["userId", "type", "title", "body", "read", "createdAt"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      userId: { bsonType: "objectId" },
      type: {
        bsonType: "string",
        enum: ["order", "payment", "shipping", "pickup", "return", "b2b", "marketing"]
      },
      title: { bsonType: "string", minLength: 1 },
      body: { bsonType: "string", minLength: 1 },
      payload: { bsonType: ["object", "null"] },
      read: { bsonType: "bool" },
      createdAt: { bsonType: "date" }
    }
  }
});

db.notifications.createIndex({ userId: 1, read: 1, createdAt: -1 }, { name: "idx_notifications_user_read" });

// =============================================================================
// 13. COLEÇÃO: logs (expiração automática em 90 dias)
// =============================================================================
ensureCollection("logs", {
  $jsonSchema: {
    bsonType: "object",
    required: ["action", "createdAt"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      userId: { bsonType: ["objectId", "null"] },
      action: { bsonType: "string", minLength: 1 },
      details: { bsonType: ["object", "null"] },
      createdAt: { bsonType: "date" }
    }
  }
});

db.logs.createIndex({ createdAt: 1 }, { expireAfterSeconds: 7776000, name: "idx_logs_ttl_90d" });

print("[DONE] Inicialização do banco 'specialty_coffee' concluída com sucesso (13 coleções).");