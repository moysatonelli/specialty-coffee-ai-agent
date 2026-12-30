const fs = require('fs');
const path = require('path');

const STOPWORDS = new Set([
    'a', 'o', 'e', 'de', 'do', 'da', 'dos', 'das', 'em', 'no', 'na', 'nos', 'nas',
    'um', 'uma', 'uns', 'umas', 'para', 'por', 'com', 'sem', 'que', 'qual', 'quais',
    'como', 'onde', 'quando', 'se', 'eu', 'meu', 'minha', 'voce', 'voces', 'tem',
    'posso', 'quero', 'saber', 'sobre', 'sao', 'esta', 'estao', 'nao', 'sim', 'os', 'as'
]);

function normalizeText(str) {
    return String(str || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9\s]/g, ' ');
}

function tokenize(str) {
    return normalizeText(str)
        .split(/\s+/)
        .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
}

function loadKnowledgeBase(kbDir) {
    const chunks = [];
    if (!fs.existsSync(kbDir)) return chunks;

    const files = fs
        .readdirSync(kbDir)
        .filter((f) => f.endsWith('.md'))
        .sort();

    for (const file of files) {
        const raw = fs.readFileSync(path.join(kbDir, file), 'utf8');
        const catMatch = raw.match(/categoria:\s*(.+)/i);
        const category = catMatch ? catMatch[1].trim() : file.replace(/\.md$/, '');
        const body = raw.replace(/^---[\s\S]*?---/, '').trim();
        const sections = body.split(/^##\s+/m).slice(1);

        for (const sec of sections) {
            const lines = sec.split(/\r?\n/);
            const title = (lines.shift() || '').trim();
            const content = lines.join('\n').trim();
            if (!title || !content) continue;

            chunks.push({
                file,
                category,
                title,
                content,
                titleTokens: tokenize(`${category} ${title}`),
                bodyTokens: tokenize(content)
            });
        }
    }

    return chunks;
}

function createRagEngine(kbDir) {
    const chunks = loadKnowledgeBase(kbDir);

    function retrieve(query, topK = 2) {
        const qTokens = tokenize(query);
        if (qTokens.length === 0) return [];

        const scored = chunks
            .map((chunk) => {
                let score = 0;
                for (const qt of qTokens) {
                    if (chunk.titleTokens.some((t) => t.startsWith(qt) || qt.startsWith(t))) {
                        score += 3;
                    }
                    if (chunk.bodyTokens.some((t) => t.startsWith(qt) || qt.startsWith(t))) {
                        score += 1;
                    }
                }
                return { chunk, score };
            })
            .filter((item) => item.score > 0)
            .sort((a, b) => b.score - a.score);

        return scored.slice(0, topK).map((s) => s.chunk);
    }

    function answer(question) {
        const matches = retrieve(question, 2);
        if (matches.length === 0) {
            return {
                answer:
                    'Não encontrei essa informação específica na nossa base de conhecimento. Posso ajudar com pedidos, NF-e, pagamentos (Pix, Boleto, Cartão 6x), entrega/frete grátis, retirada em Porto Alegre, trocas (7 dias), frescor dos cafés, Portal B2B, cursos de barista ou visitas à torrefação.',
                sources: []
            };
        }

        const primary = matches[0];
        const cleanBody = primary.content
            .replace(/\*\*/g, '')
            .replace(/`([^`]+)`/g, '$1')
            .trim();

        return {
            answer: `${primary.title}\n\n${cleanBody}`,
            sources: matches.map((m) => ({
                file: m.file,
                category: m.category,
                title: m.title
            }))
        };
    }

    return {
        chunkCount: chunks.length,
        retrieve,
        answer
    };
}

module.exports = { createRagEngine };
