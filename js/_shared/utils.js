(() => {
    const navbar = document.getElementById('navbar');
    const cartTrigger = document.getElementById('cart-trigger');
    const cartDrawer = document.getElementById('cart-drawer');
    const cartOverlay = document.getElementById('cart-overlay');
    const cartClose = document.getElementById('cart-close');
    const cartItemsEl = document.getElementById('cart-items');
    const cartCountEl = document.getElementById('cart-count');
    const cartTotalEl = document.getElementById('cart-total');
    const checkoutBtn = document.getElementById('checkout-btn');
    const toastEl = document.getElementById('toast');
    const vipForm = document.getElementById('vip-form');
    const formFeedback = document.getElementById('form-feedback');

    const cart = [];
    let toastTimer;

    const formatBRL = (value) =>
        value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

    // 1. Navbar reativa ao scroll (passive listener para 60fps)
    const onScroll = () => {
        navbar.classList.toggle('scrolled', window.scrollY > 40);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // 2. Scroll Reveal leve com IntersectionObserver
    const revealEls = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(
            (entries, obs) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('is-visible');
                        obs.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
        );
        revealEls.forEach((el) => observer.observe(el));
    } else {
        revealEls.forEach((el) => el.classList.add('is-visible'));
    }

    // 3. Toast de feedback
    const showToast = (message) => {
        toastEl.textContent = message;
        toastEl.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
    };

    // 4. Sacola lateral
    const toggleCart = (open) => {
        cartDrawer.classList.toggle('open', open);
        cartDrawer.setAttribute('aria-hidden', String(!open));
        cartOverlay.hidden = !open;
        document.body.style.overflow = open ? 'hidden' : '';
    };

    const renderCart = () => {
        const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
        const totalPrice = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

        cartCountEl.textContent = totalQty;
        cartTotalEl.textContent = formatBRL(totalPrice);

        if (cart.length === 0) {
            cartItemsEl.innerHTML = '<p class="cart-empty">Sua sacola está vazia.</p>';
            return;
        }

        cartItemsEl.innerHTML = cart
            .map(
                (item, index) => `
                <div class="cart-item">
                    <div class="cart-item-info">
                        <strong>${item.name}</strong>
                        <span>${item.qty}x ${formatBRL(item.price)}</span>
                    </div>
                    <button class="cart-remove" data-index="${index}">Remover</button>
                </div>`
            )
            .join('');
    };

    document.querySelectorAll('.add-to-cart').forEach((btn) => {
        btn.addEventListener('click', () => {
            const name = btn.dataset.name;
            const price = parseFloat(btn.dataset.price);
            const existing = cart.find((item) => item.name === name);

            if (existing) {
                existing.qty += 1;
            } else {
                cart.push({ name, price, qty: 1 });
            }

            renderCart();
            showToast(`${name} adicionado à sacola.`);
        });
    });

    cartItemsEl.addEventListener('click', (e) => {
        if (!e.target.matches('.cart-remove')) return;
        const index = Number(e.target.dataset.index);
        cart.splice(index, 1);
        renderCart();
    });

    cartTrigger.addEventListener('click', () => toggleCart(true));
    cartClose.addEventListener('click', () => toggleCart(false));
    cartOverlay.addEventListener('click', () => toggleCart(false));
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && cartDrawer.classList.contains('open')) {
            toggleCart(false);
        }
    });

    checkoutBtn.addEventListener('click', () => {
        if (cart.length === 0) {
            showToast('Adicione pelo menos um item antes de finalizar.');
            return;
        }
        toggleCart(false);
        showToast('Pedido encaminhado! Em breve você será redirecionado.');
    });

    // 5. Formulário VIP
    vipForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const nome = vipForm.nome.value.trim();
        formFeedback.textContent = `Bem-vindo(a), ${nome}! Seu cupom de 15% OFF (AROMA15) foi enviado para o seu e-mail.`;
        vipForm.reset();
    });
})();