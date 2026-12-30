(() => {
    const { renderSharedLayout, showToast } = window.AromaUI;
    renderSharedLayout();

    const tabLogin = document.getElementById('tab-login');
    const tabRegister = document.getElementById('tab-register');
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const loginFeedback = document.getElementById('login-feedback');
    const registerFeedback = document.getElementById('register-feedback');
    const demoFillBtn = document.getElementById('demo-fill-btn');

    function setTab(mode) {
        const isLogin = mode === 'login';
        tabLogin.classList.toggle('active', isLogin);
        tabRegister.classList.toggle('active', !isLogin);
        loginForm.hidden = !isLogin;
        registerForm.hidden = isLogin;
    }

    tabLogin.addEventListener('click', () => setTab('login'));
    tabRegister.addEventListener('click', () => setTab('register'));

    if (demoFillBtn) {
        demoFillBtn.addEventListener('click', () => {
            document.getElementById('login-email').value = 'cliente@aromaefogo.com.br';
            document.getElementById('login-password').value = '123456';
        });
    }

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(loginForm);
        const res = await window.AromaAPI.login(fd.get('email'), fd.get('password'));

        if (!res.data) {
            loginFeedback.textContent = 'E-mail não encontrado ou senha inválida. Use cliente@aromaefogo.com.br no modo preview.';
            return;
        }

        showToast(`Bem-vindo(a) de volta, ${res.data.name}!`);
        window.location.href = 'minha-conta.html';
    });

    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(registerForm);
        const cpf = String(fd.get('document') || '').replace(/\D/g, '');
        if (cpf.length !== 11) {
            registerFeedback.textContent = 'Informe um CPF válido com 11 dígitos (obrigatório para NF-e).';
            return;
        }

        const res = await window.AromaAPI.registerCustomer({
            name: String(fd.get('name') || ''),
            email: String(fd.get('email') || ''),
            document: cpf,
            phone: String(fd.get('phone') || ''),
            password: String(fd.get('password') || ''),
            preferredGrind: String(fd.get('preferredGrind') || 'beans'),
            emailEnabled: formChecked(registerForm, 'emailEnabled'),
            orderUpdates: formChecked(registerForm, 'orderUpdates'),
            marketingEmails: formChecked(registerForm, 'marketingEmails')
        });

        if (!res.data) {
            registerFeedback.textContent = 'Não foi possível criar a conta.';
            return;
        }

        showToast(`Conta criada com sucesso, ${res.data.name}!`);
        window.location.href = 'minha-conta.html';
    });

    function formChecked(form, name) {
        const el = form.querySelector(`input[name="${name}"]`);
        return Boolean(el && el.checked);
    }
})();
