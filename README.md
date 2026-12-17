# 📚 Base de Conhecimento SST

**Portal de alta performance para Saúde e Segurança do Trabalho e eSocial, construído em React e Next.js com catálogo normativo, calculadoras de conformidade, modo leitura e autenticação RBAC.**

---

## ✨ Principais Funcionalidades

- 🏛️ **Landing Page Institucional e Catálogo SST**
  - Métricas e dashboard interativo de conformidade eSocial (`EsocialComplianceAnalytics`) com gráficos de eventos (S-2210, S-2220, S-2240).
  - Calculadoras de risco e prazos regulatórios com fórmulas normativas de SST.
  - Gaveta de Dossiê Normativo (`NormativeDossierDrawer`) e emblemas interativos.
  - Seções em acordeão com perguntas frequentes auditadas.

- 📖 **Base de Conhecimento e Leitura Técnica**
  - Acervo completo de artigos em Markdown (GRO, PCMSO, PGR, LTCAT, NRs, eSocial, Comunicação CAT).
  - Renderização com Mermaid para diagramas de fluxos operacionais e sanitização de HTML.
  - Minha Lista (`/minha-lista`): fila de leitura personalizada, trilhas de aprendizagem e meta de tempo com progresso.
  - Controles de leitura: Realce de texto, modo Zen, estimativa de leitura e atalhos de navegação.

- **Design System de Movimento & UI**
  - Experiência editorial com `lenis` (scroll suave), `gsap`/`ScrollTrigger` e `motion/react` (`Reveal`, `Magnetic`, `FlipLink`, `Tilt`, `ContentModal`, `EditorialGallery`).
  - Paleta de comandos global (`Ctrl+K` / `Cmd+K`) com busca indexada localmente via MiniSearch.
  - Navegação responsiva com Drawer lateral e cabeçalho adaptativo com tema claro/escuro e alto contraste.

- 👤 **Identidade e Autenticação (RBAC)**
  - Autenticação com papéis granulares: Administrador, Editor e Leitor.
  - Criação de conta, recuperação de senha, login seguro e tokens EdDSA (Ed25519) com suporte a JWKS.
  - Fluxo de solicitação de papel de Editor e gestão de usuários para administradores.

- 🛠️ **Painel Administrativo (`/admin`)**
  - Gestão de artigos com editor de conteúdo e categorização.
  - Fila de moderação de comentários e sugestões de correção de leitores.
  - Aprovação/rejeição de pedidos de promoção para editor.

---

## 🚀 Como Executar

### Pré-requisitos

- Node.js 20+ ou 22
- npm

### Instalação e Execução

```bash
# Instalar dependências na raiz do monorepo
npm install

# Iniciar servidor de desenvolvimento web (porta 3000)
npm run dev --workspace=apps/web

# Verificar lint, tipagem e testes unitários
npm run check --workspace=apps/web

# Gerar build de produção
npm run build --workspace=apps/web

# Iniciar em produção
npm run start --workspace=apps/web
```

---

## 📂 Estrutura do Projeto

```
├── apps/
│   ├── api/                       # Backend de autenticação RBAC, comentários e revisões (FastAPI)
│   └── web/                       # Frontend Next.js (App Router, Tailwind CSS, PWA)
│       ├── public/                # Assets estáticos, ícones PWA, robots.txt e sitemap.xml
│       ├── scripts/               # Gerador de catálogo estático e sitemap
│       └── src/
│           ├── app/               # Rotas e páginas (App Router)
│           │   ├── admin/         # Painel administrativo e moderação
│           │   ├── artigo/        # Visualização de artigos e rotinas
│           │   ├── artigos/       # Catálogo geral
│           │   ├── conta/         # Perfil, preferências e segurança
│           │   ├── minha-lista/   # Fila de leitura e metas
│           │   ├── sobre/         # Apresentação institucional
│           │   └── ...            # Páginas de autenticação e legais
│           ├── components/        # Primitivos de UI e Motion Design System
│           ├── content/artigos/   # Artigos em Markdown versionados
│           ├── context/           # ScrollContext (Lenis) e provedores globais
│           ├── data/              # Catálogo gerado, mapeamento de artigos e glossário SST
│           ├── features/          # Módulos de domínio (articles, auth, reading, etc.)
│           └── lib/               # Utilitários, tokens de motion, storage e segurança
├── docs/                          # Arquitetura, ADRs e guias operacionais
└── README.md                      # Documentação principal
```

---

## 📄 Licença

Distribuído sob licença MIT. Consulte `LICENSE` para detalhes.
