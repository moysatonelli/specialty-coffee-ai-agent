(() => {
    const { renderSharedLayout, showToast } = window.AromaUI;
    renderSharedLayout('visita');

    const form = document.getElementById('visit-form');
    const feedback = document.getElementById('visit-feedback');
    const user = window.AromaAPI.getCurrentUser();

    if (user) {
        document.getElementById('visit-name').value = user.name || '';
        document.getElementById('visit-email').value = user.email || '';
        document.getElementById('visit-phone').value = user.phone || '';
    }

    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    document.getElementById('visit-date').min = tomorrow;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        const dateVal = String(fd.get('scheduledDate') || '');

        const res = await window.AromaAPI.createBooking({
            type: 'roastery_visit',
            courseId: null,
            title: 'Visita Guiada à Torrefação',
            visitorName: String(fd.get('visitorName') || '').trim(),
            visitorEmail: String(fd.get('visitorEmail') || '').trim(),
            visitorPhone: String(fd.get('visitorPhone') || '').trim(),
            participantsCount: Number(fd.get('participantsCount') || 1),
            scheduledDate: new Date(`${dateVal}T10:00:00`).toISOString(),
            notes: String(fd.get('notes') || '').trim() || null
        });

        if (res.data) {
            showToast('Solicitação de visita registrada!');
            feedback.textContent = 'Agendamento enviado com sucesso! Nossa equipe confirmará o horário por e-mail.';
            form.reset();
        }
    });
})();
