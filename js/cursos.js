(() => {
    const { renderSharedLayout, renderSourceBanner, formatCents, escapeHtml, showToast } = window.AromaUI;
    renderSharedLayout('cursos');

    const rootEl = document.getElementById('courses-root');
    const CATEGORY_LABELS = {
        barista: 'Barista',
        extraction: 'Métodos de Extração',
        sensory: 'Análise Sensorial'
    };

    const formatDate = (iso) =>
        iso ? new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—';

    async function init() {
        const res = await window.AromaAPI.getCourses();
        renderSourceBanner('courses-source-banner', res.source);

        const courses = res.data || [];
        const user = window.AromaAPI.getCurrentUser();

        if (courses.length === 0) {
            rootEl.innerHTML = `
                <div class="empty-state">
                    <h3>Nenhuma turma aberta no momento</h3>
                    <p>Novas turmas são publicadas na coleção <code>courses</code> do MongoDB.</p>
                </div>`;
            return;
        }

        const cardsHtml = courses
            .map((c) => {
                const spotsLeft = Math.max(0, c.maxSpots - c.enrolledCount);
                return `
                    <article class="order-card">
                        <div class="order-card-header">
                            <div>
                                <span class="tag-pill" style="margin-bottom: 8px; display: inline-block;">${escapeHtml(CATEGORY_LABELS[c.category] || c.category)}</span>
                                <h2 style="font-size: 1.7rem;">${escapeHtml(c.title)}</h2>
                                <span style="font-size: 0.85rem; color: var(--text-muted);">Instrutor: ${escapeHtml(c.instructor)} • Carga horária: ${c.durationHours}h</span>
                            </div>
                            <div style="text-align: right;">
                                <strong style="font-family: var(--font-display); font-size: 1.8rem; color: var(--accent-gold);">${formatCents(c.priceCents)}</strong>
                                <div style="font-size: 0.8rem; color: var(--text-muted);">${spotsLeft} vaga(s) restante(s)</div>
                            </div>
                        </div>
                        <p style="color: var(--text-muted); margin-bottom: 12px;">${escapeHtml(c.description)}</p>
                        <p style="font-size: 0.86rem;">
                            <strong>Data:</strong> ${formatDate(c.scheduledAt)} • <strong>Local:</strong> ${escapeHtml(c.location)}
                        </p>
                    </article>`;
            })
            .join('');

        const courseOptions = courses
            .map((c) => {
                const spotsLeft = Math.max(0, c.maxSpots - c.enrolledCount);
                return `<option value="${escapeHtml(c._id)}" data-title="${escapeHtml(c.title)}" data-date="${escapeHtml(c.scheduledAt)}" ${spotsLeft === 0 ? 'disabled' : ''}>
                    ${escapeHtml(c.title)} (${formatDate(c.scheduledAt)} — ${spotsLeft} vagas)
                </option>`;
            })
            .join('');

        rootEl.innerHTML = `
            <div class="checkout-layout">
                <div>${cardsHtml}</div>
                <aside class="checkout-section" style="margin-bottom: 0;">
                    <h2 style="margin-bottom: 16px;">Fazer Inscrição</h2>
                    <form id="course-enroll-form" class="form-grid">
                        <div class="filter-group col-12">
                            <label for="enroll-course">Turma</label>
                            <select id="enroll-course" name="courseId" class="select-field" required>${courseOptions}</select>
                        </div>
                        <div class="filter-group col-12">
                            <label for="enroll-name">Nome Completo</label>
                            <input id="enroll-name" name="visitorName" class="input-field" value="${escapeHtml(user?.name || '')}" required>
                        </div>
                        <div class="filter-group col-12">
                            <label for="enroll-email">E-mail</label>
                            <input id="enroll-email" name="visitorEmail" class="input-field" type="email" value="${escapeHtml(user?.email || '')}" required>
                        </div>
                        <div class="filter-group col-8">
                            <label for="enroll-phone">Telefone / WhatsApp</label>
                            <input id="enroll-phone" name="visitorPhone" class="input-field" value="${escapeHtml(user?.phone || '')}" placeholder="(51) 99999-0000" required>
                        </div>
                        <div class="filter-group col-4">
                            <label for="enroll-qty">Vagas</label>
                            <input id="enroll-qty" name="participantsCount" class="input-field" type="number" min="1" max="5" value="1" required>
                        </div>
                        <div class="filter-group col-12">
                            <label for="enroll-notes">Observações (opcional)</label>
                            <textarea id="enroll-notes" name="notes" class="textarea-field" rows="2"></textarea>
                        </div>
                        <div class="col-12">
                            <button type="submit" class="btn btn-gold btn-full">Confirmar Inscrição</button>
                        </div>
                    </form>
                </aside>
            </div>
        `;

        const form = document.getElementById('course-enroll-form');
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const fd = new FormData(form);
            const sel = document.getElementById('enroll-course');
            const selectedOpt = sel.options[sel.selectedIndex];

            const bookingRes = await window.AromaAPI.createBooking({
                type: 'course_enrollment',
                courseId: sel.value,
                title: selectedOpt?.dataset.title || 'Curso Barista',
                visitorName: String(fd.get('visitorName') || '').trim(),
                visitorEmail: String(fd.get('visitorEmail') || '').trim(),
                visitorPhone: String(fd.get('visitorPhone') || '').trim(),
                participantsCount: Number(fd.get('participantsCount') || 1),
                scheduledDate: selectedOpt?.dataset.date || new Date().toISOString(),
                notes: String(fd.get('notes') || '').trim() || null
            });

            if (bookingRes.data) {
                showToast('Inscrição registrada com sucesso! Enviaremos os detalhes por e-mail.');
                init();
            }
        });
    }

    init();
})();
