# ☕ Specialty Coffee AI Agent (RAG)

E-commerce de cafés especiais integrado a um agente de atendimento com Inteligência Artificial (RAG), desenvolvido para responder dúvidas de clientes com base em uma base de conhecimento estruturada (FAQ).

## 🎯 Objetivo do Projeto
Construir uma aplicação web completa que una uma interface de e-commerce de cafés especiais a um fluxo de **Retrieval-Augmented Generation (RAG)**, garantindo respostas precisas sobre pedidos, pagamentos, entregas, produtos e atendimento B2B.

## 📂 Estrutura do Projeto
```text
specialty-coffee-ai-agent/
├── assets/          # Imagens de produtos (cafés e moedores)
├── css/             # Estilos globais e compartilhados
├── js/              # Utilitários e lógica do frontend
├── knowledge-base/  # Base de conhecimento em Markdown (FAQ categorizada para o RAG)
├── pages/           # Páginas internas da aplicação
└── index.html       # Página principal

## 🧠 Base de Conhecimento (RAG)
A pasta `knowledge-base/` contém os documentos segmentados por tema para facilitar a vetorização e recuperação de contexto pelo agente:
- Pedidos e compras
- Pagamento
- Entrega e frete
- Trocas e devoluções
- Produtos e café
- Portal corporativo (B2B)
- Informações gerais

## 🚧 Status do Projeto
- [x] Estrutura inicial do frontend e assets
- [x] Base de conhecimento (FAQ) estruturada em Markdown
- [ ] Pipeline de ingestão e vetorização (RAG)
- [ ] API do agente de atendimento
- [ ] Integração do widget de chat no frontend