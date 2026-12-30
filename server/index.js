require('dotenv').config();

const path = require('path');
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const { MongoClient, ObjectId } = require('mongodb');
const { createRagEngine } = require('./rag');

const PORT = Number(process.env.API_PORT || 3000);
const MONGODB_URI =
    process.env.MONGODB_URI ||
    'mongodb://admin:admin123@127.0.0.1:27018/specialty_coffee?authSource=admin';
const DB_NAME = process.env.MONGO_DATABASE || 'specialty_coffee';
const ROOT_DIR = path.resolve(__dirname, '..');

const app = express();
app.use(cors());
app.use(express.json());

// Serve o frontend estático (index.html, pages/, css/, js/, assets/)
app.use(express.static(ROOT_DIR));

const rag = createRagEngine(path.join(ROOT_DIR, 'knowledge-base'));

let db;

function toObjectId(id) {
    if (!id) return null;
    if (id instanceof ObjectId) return id;
    if (typeof id === 'string' && ObjectId.isValid(id)) return new ObjectId(id);
    return null;
}

function sanitizeUser(user) {
    if (!user) return null;
    const { passwordHash: _ignored, ...safe } = user;
    return safe;
}

async function getRequestUser(req) {
    const userId = toObjectId(req.header('x-user-id'));
    if (!userId) return null;
    return db.collection('users').findOne({ _id: userId, deletedAt: null });
}

// =============================================================================
// Health Check
// =============================================================================
app.get('/api/health', async (_req, res) => {
    try {
        await db.command({ ping: 1 });
        const collections = await db.listCollections().toArray();
        res.json({
            status: 'ok',
            database: DB_NAME,
            collectionsCount: collections.length,
            ragChunks: rag.chunkCount
        });
    } catch (err) {
        res.status(500).json({ status: 'error', message: err.message });
    }
});

// =============================================================================
// 1. Categories
// =============================================================================
app.get('/api/categories', async (req, res) => {
    try {
        const filter = {};
        if (req.query.isActive === 'true') filter.isActive = true;
        const items = await db.collection('categories').find(filter).sort({ name: 1 }).toArray();
        res.json(items);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// =============================================================================
// 2. Products & Reviews
// =============================================================================
app.get('/api/products', async (req, res) => {
    try {
        const filter = { isActive: true };
        if (req.query.featured === 'true') filter.featured = true;
        if (req.query.category) filter['category.slug'] = String(req.query.category);
        if (req.query.productType) filter.productType = String(req.query.productType);
        if (req.query.grindType) {
            filter.variants = {
                $elemMatch: { isActive: true, grindType: String(req.query.grindType) }
            };
        }
        if (req.query.search) {
            const regex = new RegExp(String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
            filter.$or = [
                { name: regex },
                { 'descriptions.pt_BR': regex },
                { 'attributes.value': regex }
            ];
        }

        const products = await db.collection('products').find(filter).sort({ featured: -1, name: 1 }).toArray();
        res.json(products);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/products/:slug', async (req, res) => {
    try {
        const product = await db.collection('products').findOne({
            slug: String(req.params.slug),
            isActive: true
        });
        if (!product) return res.status(404).json({ error: 'Produto não encontrado' });
        res.json(product);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/products/:productId/reviews', async (req, res) => {
    try {
        const pid = toObjectId(req.params.productId);
        if (!pid) return res.json([]);

        const reviews = await db
            .collection('reviews')
            .aggregate([
                { $match: { productId: pid, isActive: true } },
                { $sort: { createdAt: -1 } },
                {
                    $lookup: {
                        from: 'users',
                        localField: 'userId',
                        foreignField: '_id',
                        as: 'author'
                    }
                },
                {
                    $addFields: {
                        authorName: { $ifNull: [{ $arrayElemAt: ['$author.name', 0] }, 'Cliente Verificado'] }
                    }
                },
                { $project: { author: 0 } }
            ])
            .toArray();

        res.json(reviews);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// =============================================================================
// 3. Coupons
// =============================================================================
app.get('/api/coupons/vip', async (_req, res) => {
    try {
        const coupon = await db.collection('coupons').findOne({ isActive: true, firstPurchaseOnly: true });
        res.json(coupon || null);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/coupons/:code', async (req, res) => {
    try {
        const code = String(req.params.code || '').trim().toUpperCase();
        const now = new Date();
        const coupon = await db.collection('coupons').findOne({
            code,
            isActive: true,
            validFrom: { $lte: now },
            $or: [{ validUntil: null }, { validUntil: { $gte: now } }]
        });
        if (!coupon) return res.status(404).json({ error: 'Cupom inválido ou expirado' });
        res.json(coupon);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// =============================================================================
// 4. Auth (Login, Register PF, Register B2B)
// =============================================================================
app.post('/api/auth/login', async (req, res) => {
    try {
        const email = String(req.body.email || '').trim().toLowerCase();
        const password = String(req.body.password || '');
        const user = await db.collection('users').findOne({ email, deletedAt: null });

        if (!user) return res.status(401).json({ error: 'Credenciais inválidas' });

        // Aceita hash bcrypt real OU senha demo '123456' para contas criadas pelo scripts/seed.js
        const isSeedPlaceholderHash = user.passwordHash.includes('5e5e5e5e5e5e');
        const valid = isSeedPlaceholderHash
            ? password === '123456'
            : await bcrypt.compare(password, user.passwordHash);

        if (!valid) {
            await db.collection('users').updateOne(
                { _id: user._id },
                { $inc: { loginAttempts: 1 }, $set: { updatedAt: new Date() } }
            );
            return res.status(401).json({ error: 'Credenciais inválidas' });
        }

        const now = new Date();
        await db.collection('users').updateOne(
            { _id: user._id },
            { $set: { lastLoginAt: now, loginAttempts: 0, updatedAt: now } }
        );

        await db.collection('logs').insertOne({
            userId: user._id,
            action: 'login',
            details: { email: user.email, role: user.role },
            createdAt: now
        });

        res.json(sanitizeUser(user));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/auth/register', async (req, res) => {
    try {
        const now = new Date();
        const email = String(req.body.email || '').trim().toLowerCase();
        const document = String(req.body.document || '').replace(/\D/g, '');
        const password = String(req.body.password || '');

        if (!email || document.length !== 11 || password.length < 6) {
            return res.status(400).json({ error: 'Informe e-mail válido, CPF (11 dígitos) e senha (6+ caracteres).' });
        }

        const passwordHash = await bcrypt.hash(password, 10);
        const doc = {
            email,
            name: String(req.body.name || '').trim(),
            passwordHash,
            role: 'customer',
            personType: 'pf',
            document,
            phone: req.body.phone ? String(req.body.phone).trim() : null,
            avatarUrl: null,
            b2bProfile: null,
            preferences: {
                language: 'pt-BR',
                currency: 'BRL',
                preferredGrind: req.body.preferredGrind || 'beans'
            },
            notificationsConfig: {
                emailEnabled: Boolean(req.body.emailEnabled ?? true),
                marketingEmails: Boolean(req.body.marketingEmails ?? true),
                orderUpdates: Boolean(req.body.orderUpdates ?? true)
            },
            addresses: [],
            lastLoginAt: now,
            loginAttempts: 0,
            createdAt: now,
            updatedAt: now,
            deletedAt: null
        };

        const result = await db.collection('users').insertOne(doc);
        res.status(201).json(sanitizeUser({ ...doc, _id: result.insertedId }));
    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({ error: 'E-mail ou CPF já cadastrado.' });
        }
        res.status(400).json({ error: err.message });
    }
});

app.post('/api/b2b/register', async (req, res) => {
    try {
        const now = new Date();
        const email = String(req.body.email || '').trim().toLowerCase();
        const cnpj = String(req.body.cnpj || '').replace(/\D/g, '');
        const password = String(req.body.password || '');

        if (!email || cnpj.length !== 14 || password.length < 6) {
            return res.status(400).json({ error: 'Informe e-mail, CNPJ válido (14 dígitos) e senha (6+ caracteres).' });
        }

        const passwordHash = await bcrypt.hash(password, 10);
        const addresses = [];
        if (req.body.address) {
            addresses.push({
                _id: new ObjectId(),
                label: req.body.address.label || 'Comercial',
                recipientName: String(req.body.address.recipientName || req.body.companyName || '').trim(),
                street: String(req.body.address.street || '').trim(),
                number: String(req.body.address.number || '').trim(),
                complement: req.body.address.complement || null,
                neighborhood: String(req.body.address.neighborhood || '').trim(),
                city: String(req.body.address.city || '').trim(),
                state: String(req.body.address.state || '').trim().toUpperCase(),
                zipCode: String(req.body.address.zipCode || '').trim(),
                isDefault: true
            });
        }

        const doc = {
            email,
            name: String(req.body.name || '').trim(),
            passwordHash,
            role: 'b2b',
            personType: 'pj',
            document: cnpj,
            phone: req.body.phone ? String(req.body.phone).trim() : null,
            avatarUrl: null,
            b2bProfile: {
                companyName: String(req.body.companyName || '').trim(),
                tradeName: req.body.tradeName ? String(req.body.tradeName).trim() : null,
                cnpj,
                segment: req.body.segment || 'cafeteria',
                approvalStatus: 'pending',
                documentsSubmitted: Boolean(req.body.documentsSubmitted),
                approvedAt: null,
                minOrderCents: 50000,
                discountPercent: 0,
                paymentTerms: null
            },
            preferences: { language: 'pt-BR', currency: 'BRL', preferredGrind: 'beans' },
            notificationsConfig: { emailEnabled: true, marketingEmails: false, orderUpdates: true },
            addresses,
            lastLoginAt: now,
            loginAttempts: 0,
            createdAt: now,
            updatedAt: now,
            deletedAt: null
        };

        const result = await db.collection('users').insertOne(doc);
        res.status(201).json(sanitizeUser({ ...doc, _id: result.insertedId }));
    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({ error: 'E-mail ou CNPJ já cadastrado.' });
        }
        res.status(400).json({ error: err.message });
    }
});

// =============================================================================
// 5. User Profile, Addresses & Notifications
// =============================================================================
app.patch('/api/users/me', async (req, res) => {
    try {
        const user = await getRequestUser(req);
        if (!user) return res.status(401).json({ error: 'Não autenticado' });

        const updates = {
            name: req.body.name ? String(req.body.name).trim() : user.name,
            phone: req.body.phone !== undefined ? (req.body.phone || null) : user.phone,
            preferences: { ...(user.preferences || {}), ...(req.body.preferences || {}) },
            notificationsConfig: { ...(user.notificationsConfig || {}), ...(req.body.notificationsConfig || {}) },
            updatedAt: new Date()
        };

        await db.collection('users').updateOne({ _id: user._id }, { $set: updates });
        const fresh = await db.collection('users').findOne({ _id: user._id });
        res.json(sanitizeUser(fresh));
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.post('/api/users/me/addresses', async (req, res) => {
    try {
        const user = await getRequestUser(req);
        if (!user) return res.status(401).json({ error: 'Não autenticado' });

        const newAddr = {
            _id: new ObjectId(),
            label: String(req.body.label || 'Endereço').trim(),
            recipientName: String(req.body.recipientName || user.name).trim(),
            street: String(req.body.street || '').trim(),
            number: String(req.body.number || '').trim(),
            complement: req.body.complement ? String(req.body.complement).trim() : null,
            neighborhood: String(req.body.neighborhood || '').trim(),
            city: String(req.body.city || '').trim(),
            state: String(req.body.state || '').trim().toUpperCase(),
            zipCode: String(req.body.zipCode || '').trim(),
            isDefault: Boolean(req.body.isDefault)
        };

        const addresses = [...(user.addresses || [])];
        if (newAddr.isDefault) addresses.forEach((a) => { a.isDefault = false; });
        addresses.push(newAddr);

        await db.collection('users').updateOne(
            { _id: user._id },
            { $set: { addresses, updatedAt: new Date() } }
        );
        const fresh = await db.collection('users').findOne({ _id: user._id });
        res.status(201).json(sanitizeUser(fresh));
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.delete('/api/users/me/addresses/:addressId', async (req, res) => {
    try {
        const user = await getRequestUser(req);
        if (!user) return res.status(401).json({ error: 'Não autenticado' });

        const addrId = toObjectId(req.params.addressId);
        const addresses = (user.addresses || []).filter((a) => !a._id.equals(addrId));

        await db.collection('users').updateOne(
            { _id: user._id },
            { $set: { addresses, updatedAt: new Date() } }
        );
        const fresh = await db.collection('users').findOne({ _id: user._id });
        res.json(sanitizeUser(fresh));
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.get('/api/notifications', async (req, res) => {
    try {
        const user = await getRequestUser(req);
        if (!user) return res.status(401).json({ error: 'Não autenticado' });

        const list = await db
            .collection('notifications')
            .find({ userId: user._id })
            .sort({ createdAt: -1 })
            .toArray();
        res.json(list);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.patch('/api/notifications/:id/read', async (req, res) => {
    try {
        const user = await getRequestUser(req);
        if (!user) return res.status(401).json({ error: 'Não autenticado' });

        const notifId = toObjectId(req.params.id);
        if (notifId) {
            await db.collection('notifications').updateOne(
                { _id: notifId, userId: user._id },
                { $set: { read: true } }
            );
        }
        const list = await db
            .collection('notifications')
            .find({ userId: user._id })
            .sort({ createdAt: -1 })
            .toArray();
        res.json(list);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// =============================================================================
// 6. Orders & Payments
// =============================================================================
app.post('/api/orders', async (req, res) => {
    try {
        const now = new Date();
        let user = await getRequestUser(req);
        if (!user) {
            // Fallback para cliente padrão do banco caso compra rápida sem login
            user = await db.collection('users').findOne({ role: 'customer', deletedAt: null });
        }
        if (!user) return res.status(400).json({ error: 'Nenhum usuário disponível para vincular o pedido.' });

        const { order: orderInput, payment: paymentInput } = req.body;
        const seq = String(Math.floor(1000 + Math.random() * 9000));
        const orderNumber = `ORD-${now.getFullYear()}-${seq}`;
        const isPix = paymentInput.method === 'pix';

        const orderDoc = {
            orderNumber,
            userId: user._id,
            orderChannel: orderInput.orderChannel === 'b2b' ? 'b2b' : 'b2c',
            status: isPix ? 'confirmed' : 'pending_payment',
            paymentStatus: isPix ? 'paid' : 'pending',
            deliveryMethod: orderInput.deliveryMethod === 'store_pickup' ? 'store_pickup' : 'shipping',
            shippingAddress: orderInput.shippingAddress || null,
            shipping: orderInput.shipping || null,
            pickupDetails: orderInput.pickupDetails || null,
            invoice: {
                status: isPix ? 'issued' : 'pending',
                number: isPix ? `00${seq}` : null,
                accessKey: null,
                recipientDocument: String(orderInput.invoice?.recipientDocument || user.document),
                pdfUrl: isPix ? `https://nfe.aromaefogo.com.br/00${seq}.pdf` : null,
                issuedAt: isPix ? now : null
            },
            lineItems: (orderInput.lineItems || []).map((i) => ({
                productId: toObjectId(i.productId) || new ObjectId(),
                variantId: toObjectId(i.variantId) || new ObjectId(),
                sku: String(i.sku),
                productName: String(i.productName),
                variantLabel: String(i.variantLabel),
                quantity: Number(i.quantity),
                unitPriceCents: Number(i.unitPriceCents),
                subtotalCents: Number(i.subtotalCents)
            })),
            couponCode: orderInput.couponCode || null,
            subtotalCents: Number(orderInput.subtotalCents),
            discountCents: Number(orderInput.discountCents || 0),
            shippingCostCents: Number(orderInput.shippingCostCents || 0),
            grandTotalCents: Number(orderInput.grandTotalCents),
            cancellationReason: null,
            paidAt: isPix ? now : null,
            shippedAt: null,
            deliveredAt: null,
            cancelledAt: null,
            createdAt: now,
            updatedAt: now
        };

        const orderRes = await db.collection('orders').insertOne(orderDoc);

        const paymentDoc = {
            orderId: orderRes.insertedId,
            userId: user._id,
            method: paymentInput.method,
            gateway: paymentInput.gateway || 'mercadopago',
            status: isPix ? 'completed' : 'pending',
            amountCents: Number(paymentInput.amountCents),
            installments: Number(paymentInput.installments || 1),
            cardBrand: paymentInput.cardBrand || null,
            cardLast4: paymentInput.cardLast4 || null,
            transactionId: `TXN-AF-${Date.now()}`,
            rawResponse: { simulated: true, approved: isPix },
            paidAt: isPix ? now : null,
            expiresAt:
                paymentInput.method === 'boleto'
                    ? new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000)
                    : isPix
                      ? new Date(now.getTime() + 30 * 60 * 1000)
                      : null,
            createdAt: now,
            updatedAt: now
        };

        const payRes = await db.collection('payments').insertOne(paymentDoc);

        if (orderDoc.couponCode) {
            await db.collection('coupons').updateOne(
                { code: orderDoc.couponCode },
                { $inc: { usedCount: 1 }, $set: { updatedAt: now } }
            );
        }

        await db.collection('logs').insertOne({
            userId: user._id,
            action: 'order_created',
            details: { orderId: orderRes.insertedId, orderNumber },
            createdAt: now
        });

        res.status(201).json({
            order: { ...orderDoc, _id: orderRes.insertedId },
            payment: { ...paymentDoc, _id: payRes.insertedId }
        });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.get('/api/orders/me', async (req, res) => {
    try {
        const user = await getRequestUser(req);
        if (!user) return res.status(401).json({ error: 'Não autenticado' });

        const orders = await db
            .collection('orders')
            .find({ userId: user._id })
            .sort({ createdAt: -1 })
            .toArray();

        const orderIds = orders.map((o) => o._id);
        const payments = await db.collection('payments').find({ orderId: { $in: orderIds } }).toArray();
        const payMap = new Map(payments.map((p) => [String(p.orderId), p]));

        res.json(orders.map((order) => ({ order, payment: payMap.get(String(order._id)) || null })));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/orders/:orderNumber', async (req, res) => {
    try {
        const order = await db.collection('orders').findOne({ orderNumber: String(req.params.orderNumber) });
        if (!order) return res.status(404).json({ error: 'Pedido não encontrado' });
        const payment = await db.collection('payments').findOne({ orderId: order._id });
        res.json({ order, payment });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.patch('/api/orders/:orderNumber/cancel', async (req, res) => {
    try {
        const now = new Date();
        const order = await db.collection('orders').findOne({ orderNumber: String(req.params.orderNumber) });
        if (!order) return res.status(404).json({ error: 'Pedido não encontrado' });

        if (!['pending_payment', 'confirmed', 'preparing'].includes(order.status)) {
            return res.status(400).json({ error: 'Pedido já enviado não pode ser cancelado.' });
        }

        const reason = String(req.body.reason || 'Cancelado pelo cliente antes do envio');
        await db.collection('orders').updateOne(
            { _id: order._id },
            { $set: { status: 'cancelled', cancellationReason: reason, cancelledAt: now, updatedAt: now } }
        );
        res.json({ status: 'cancelled', cancellationReason: reason, cancelledAt: now });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// =============================================================================
// 7. Returns (Trocas e Devoluções)
// =============================================================================
app.get('/api/returns/me', async (req, res) => {
    try {
        const user = await getRequestUser(req);
        if (!user) return res.status(401).json({ error: 'Não autenticado' });

        const list = await db
            .collection('returns')
            .aggregate([
                { $match: { userId: user._id } },
                { $sort: { createdAt: -1 } },
                {
                    $lookup: {
                        from: 'orders',
                        localField: 'orderId',
                        foreignField: '_id',
                        as: 'orderDoc'
                    }
                },
                {
                    $addFields: {
                        orderNumber: { $arrayElemAt: ['$orderDoc.orderNumber', 0] }
                    }
                },
                { $project: { orderDoc: 0 } }
            ])
            .toArray();

        res.json(list);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/returns', async (req, res) => {
    try {
        const user = await getRequestUser(req);
        if (!user) return res.status(401).json({ error: 'Não autenticado' });

        const now = new Date();
        const order = await db.collection('orders').findOne({
            orderNumber: String(req.body.orderNumber || ''),
            userId: user._id
        });
        if (!order) return res.status(404).json({ error: 'Pedido não encontrado' });

        const seq = String(Math.floor(1000 + Math.random() * 9000));
        const doc = {
            returnNumber: `RET-${now.getFullYear()}-${seq}`,
            orderId: order._id,
            userId: user._id,
            type: req.body.type === 'defect' ? 'defect' : 'regret',
            resolution: req.body.resolution === 'exchange' ? 'exchange' : 'refund',
            status: 'requested',
            reason: String(req.body.reason || '').trim(),
            photoUrls: Array.isArray(req.body.photoUrls) ? req.body.photoUrls : [],
            items: (order.lineItems || []).map((i) => ({
                productId: i.productId,
                variantId: i.variantId,
                sku: i.sku,
                quantity: i.quantity
            })),
            returnShippingPaidByStore: true,
            refundAmountCents: Number(req.body.refundAmountCents || order.grandTotalCents),
            requestedAt: now,
            analyzedAt: null,
            completedAt: null,
            createdAt: now,
            updatedAt: now
        };

        const result = await db.collection('returns').insertOne(doc);
        res.status(201).json({ ...doc, _id: result.insertedId, orderNumber: order.orderNumber });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// =============================================================================
// 8. Courses & Bookings (Visitas + Inscrições em Cursos)
// =============================================================================
app.get('/api/courses', async (_req, res) => {
    try {
        const list = await db
            .collection('courses')
            .find({ isActive: true })
            .sort({ scheduledAt: 1 })
            .toArray();
        res.json(list);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/bookings/me', async (req, res) => {
    try {
        const user = await getRequestUser(req);
        if (!user) return res.status(401).json({ error: 'Não autenticado' });

        const list = await db
            .collection('bookings')
            .aggregate([
                { $match: { userId: user._id } },
                { $sort: { scheduledDate: 1 } },
                {
                    $lookup: {
                        from: 'courses',
                        localField: 'courseId',
                        foreignField: '_id',
                        as: 'courseDoc'
                    }
                },
                {
                    $addFields: {
                        title: {
                            $cond: [
                                { $eq: ['$type', 'roastery_visit'] },
                                'Visita Guiada à Torrefação',
                                { $ifNull: [{ $arrayElemAt: ['$courseDoc.title', 0] }, 'Curso Barista'] }
                            ]
                        }
                    }
                },
                { $project: { courseDoc: 0 } }
            ])
            .toArray();

        res.json(list);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/bookings', async (req, res) => {
    try {
        const now = new Date();
        const user = await getRequestUser(req);
        const courseId = toObjectId(req.body.courseId);
        const participantsCount = Number(req.body.participantsCount || 1);

        const doc = {
            userId: user ? user._id : null,
            type: req.body.type === 'course_enrollment' ? 'course_enrollment' : 'roastery_visit',
            courseId: req.body.type === 'course_enrollment' ? courseId : null,
            visitorName: String(req.body.visitorName || '').trim(),
            visitorEmail: String(req.body.visitorEmail || '').trim(),
            visitorPhone: String(req.body.visitorPhone || '').trim(),
            participantsCount,
            scheduledDate: new Date(req.body.scheduledDate || now),
            status: 'pending',
            notes: req.body.notes ? String(req.body.notes).trim() : null,
            createdAt: now,
            updatedAt: now
        };

        const result = await db.collection('bookings').insertOne(doc);

        if (doc.type === 'course_enrollment' && courseId) {
            await db.collection('courses').updateOne(
                { _id: courseId },
                { $inc: { enrolledCount: participantsCount }, $set: { updatedAt: now } }
            );
        }

        res.status(201).json({ ...doc, _id: result.insertedId });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// =============================================================================
// 9. Agente de IA (RAG sobre knowledge-base/)
// =============================================================================
app.post('/api/chat', async (req, res) => {
    try {
        const message = String(req.body.message || '').trim();
        if (!message) return res.status(400).json({ error: 'Mensagem vazia' });

        const result = rag.answer(message);
        const user = await getRequestUser(req);

        await db.collection('logs').insertOne({
            userId: user ? user._id : null,
            action: 'rag_chat',
            details: { message, sources: result.sources.map((s) => s.file) },
            createdAt: new Date()
        });

        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// =============================================================================
// Bootstrap
// =============================================================================
async function start() {
    const client = new MongoClient(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    await client.connect();
    db = client.db(DB_NAME);
    await db.command({ ping: 1 });

    app.listen(PORT, '127.0.0.1', () => {
        console.log(`[OK] Conectado ao MongoDB (${DB_NAME})`);
        console.log(`[OK] RAG carregado com ${rag.chunkCount} seções da knowledge-base/`);
        console.log(`[OK] Servidor Aroma & Fogo rodando em http://localhost:${PORT}`);
    });
}

start().catch((err) => {
    console.error('[ERRO] Falha ao iniciar servidor:', err.message);
    process.exit(1);
});
