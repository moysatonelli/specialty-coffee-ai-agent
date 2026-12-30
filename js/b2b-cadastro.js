(() => {
    const { renderSharedLayout, showToast } = window.AromaUI;
    renderSharedLayout('b2b');

    const form = document.getElementById('b2b-register-form');
    const feedback = document.getElementById('b2b-reg-feedback');

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        const cnpj = String(fd.get('cnpj') || '').replace(/\D/g, '');
        if (cnpj.length !== 14) {
            feedback.textContent = 'Informe um CNPJ válido com 14 dígitos (obrigatório para o Portal B2B).';
            return;
        }

        const res = await window.AromaAPI.registerB2B({
            companyName: String(fd.get('companyName') || ''),
            tradeName: String(fd.get('tradeName') || ''),
            cnpj,
            segment: String(fd.get('segment') || 'cafeteria'),
            name: String(fd.get('name') || ''),
            phone: String(fd.get('phone') || ''),
            email: String(fd.get('email') || ''),
            password: String(fd.get('password') || ''),
            documentsSubmitted: Boolean(form.querySelector('input[name="documentsSubmitted"]').checked),
            address: {
                label: 'Comercial',
                recipientName: String(fd.get('tradeName') || fd.get('companyName') || ''),
                zipCode: String(fd.get('zipCode') || '').trim(),
                street: String(fd.get('street') || '').trim(),
                number: String(fd.get('number') || '').trim(),
                complement: null,
                neighborhood: String(fd.get('neighborhood') || '').trim(),
                city: String(fd.get('city') || '').trim(),
                state: String(fd.get('state') || '').trim().toUpperCase()
            }
        });

        if (!res.data) {
            feedback.textContent = 'Não foi possível enviar o cadastro B2B.';
            return;
        }

        showToast('Cadastro B2B enviado! Análise comercial em até 2 dias úteis.');
        window.location.href = 'b2b-portal.html';
    });
})();
