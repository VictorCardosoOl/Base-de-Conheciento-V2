# Auditoria de QA, Pirâmide de Testes & Arquitetura Shift-Left (CI/CD)

> **Escopo:** Auditoria técnica de Engenharia de Qualidade (SDET / QA & DevOps) sobre o monorepo `Base-de-Conheciento-V2` (Next.js App Router em `apps/web`, Turborepo na raiz e workflows em `.github/workflows/`). Todos os achados, métricas e caminhos citados abaixo refletem exclusivamente os arquivos de configuração, código-fonte e logs observados no repositório.

---

## Sumário Executivo: Stack de QA e Ferramentas Ativas

| Camada | Tecnologia / Configuração Observada | Localização | Status Atual |
| --- | --- | --- | --- |
| **Testes de Unidade / Integração** | `vitest` `5.0.0`, `@vitest/coverage-v8` `5.0.0`, `jsdom` `30.0.1`, `happy-dom` `20.14.5`, `@testing-library/jest-dom` | [vitest.config.ts](file:///c:/Users/victo/OneDrive/Documentos/GitHub/Base-de-Conheciento-V2/apps/web/vitest.config.ts) | **Ativo** (50 arquivos / 495 testes; execução local em ~76.44s) |
| **Testes E2E & A11y** | `@playwright/test` `1.63.0`, `@axe-core/playwright` `4.13.0` (`Desktop Chrome` e `Pixel 5`) | [playwright.config.ts](file:///c:/Users/victo/OneDrive/Documentos/GitHub/Base-de-Conheciento-V2/apps/web/playwright.config.ts) | **Parcial / Desativado em PR** (13 specs em `apps/web/e2e/`, rodam apenas via `workflow_dispatch`) |
| **Análise Estática & Pre-commit** | ESLint, TypeScript (`tsc --noEmit`), Husky + `lint-staged` (`markdownlint`, `prettier`) | [eslint.config.mjs](file:///c:/Users/victo/OneDrive/Documentos/GitHub/Base-de-Conheciento-V2/apps/web/eslint.config.mjs), [.husky/pre-commit](file:///c:/Users/victo/OneDrive/Documentos/GitHub/Base-de-Conheciento-V2/apps/web/.husky/pre-commit) | **Ativo** (sem testes unitários nem `typecheck` no hook local) |
| **CI/CD Quality & Security Gates** | GitHub Actions (`quality`, `security`, `e2e`) + CodeQL semanal + Turborepo | [ci-quality-gates.yml](file:///c:/Users/victo/OneDrive/Documentos/GitHub/Base-de-Conheciento-V2/.github/workflows/ci-quality-gates.yml), [codeql.yml](file:///c:/Users/victo/OneDrive/Documentos/GitHub/Base-de-Conheciento-V2/.github/workflows/codeql.yml), [turbo.json](file:///c:/Users/victo/OneDrive/Documentos/GitHub/Base-de-Conheciento-V2/turbo.json) | **Ativo para unidade/build/security**; Staging & Nightly criados nesta entrega |
| **Mutation Testing** | Stryker Mutator (`vitest` runner, `coverageAnalysis: 'perTest'`) | [stryker.config.mjs](file:///c:/Users/victo/OneDrive/Documentos/GitHub/Base-de-Conheciento-V2/apps/web/stryker.config.mjs) | **Provisionado nesta entrega** (requer instalação de `@stryker-mutator/core` e `@stryker-mutator/vitest-runner`) |
| **Carga, Estresse & Saturação** | Grafana K6 (perfis `smoke`, `load`, `stress` 100→500→1000 VUs) | [k6-load-test.js](file:///c:/Users/victo/OneDrive/Documentos/GitHub/Base-de-Conheciento-V2/tests/performance/k6-load-test.js) | **Provisionado nesta entrega** + workflow [qa-nightly-and-staging.yml](file:///c:/Users/victo/OneDrive/Documentos/GitHub/Base-de-Conheciento-V2/.github/workflows/qa-nightly-and-staging.yml) |

---

## Pilar 1: Cobertura de Código e Gestão de Regressão

### 1.1 Auditoria de Ferramentas
- **Engine de Cobertura:** `@vitest/coverage-v8` (`5.0.0`) configurado em `apps/web/vitest.config.ts` com reporters `['text', 'json', 'html']`.
- **Thresholds Atuais:** Metas globais fixadas uniformemente em **70%** (`lines: 70`, `functions: 70`, `branches: 70`, `statements: 70`).
- **Risco do Threshold Plano:** Um limite global único de 70% permite que componentes de apresentação simples compensem ausência de testes em fluxos críticos de autorização, proxy, sanitização e rotas `/api/*`, mascarando risco de regressão em produção.

### 1.2 Pontos Cegos e Caminhos Críticos Descobertos
Os seguintes módulos centrais de domínio, rotas de API e lógica interativa **não possuem arquivos dedicados de teste unitário/integração** no mapeamento atual:
1. **Rotas de API & Fronteiras de Sessão/Auditoria:**
   - `apps/web/src/app/api/session/route.ts`
   - `apps/web/src/app/api/audit-logs/route.ts`
2. **Domínio B2B / Multi-empresa / Auth & Admin Clients:**
   - `apps/web/src/features/auth/companies.ts`
   - `apps/web/src/features/auth/company-actions.ts`
   - `apps/web/src/features/auth/admin-client.ts`
3. **Mapeamento, Persistência e Busca de Artigos:**
   - `apps/web/src/features/articles/database-articles-client.ts`
   - `apps/web/src/features/articles/db-article-mapper.ts`
   - `apps/web/src/features/articles/server-articles.ts`
   - `apps/web/src/features/articles/articles-browser-client.ts`
4. **Auditoria de Eventos & Hooks de Leitura:**
   - `apps/web/src/features/audit/audit-client.ts`
   - `apps/web/src/features/reading/use-reading-goal-tracker.ts`
   - `apps/web/src/features/reading/use-reading-progress.ts`
   - `apps/web/src/features/articles/hooks/use-text-highlighter.ts`
   - `apps/web/src/features/articles/hooks/use-zen-mode.ts`
5. **Componentes Institucionais com Estado & Interatividade:**
   - `apps/web/src/features/institutional/components/FaqAccordionSection.tsx`
   - `apps/web/src/features/institutional/components/EsocialComplianceAnalytics.tsx`
   - `apps/web/src/features/institutional/components/NormativeDossierDrawer.tsx`
   - `apps/web/src/features/institutional/components/InstitutionalLandingPage.tsx`

Além dos arquivos descobertos, a cobertura precisa evoluir de validação de "caminho feliz" para **testes de fronteira, dados malformados e exceções** (ex.: payloads JSON inválidos em `/api/session` e `/api/audit-logs`, timeouts de rede para `AUTH_INTERNAL_URL`, tokens expirados em `proxy.ts`, e divisões/alíquotas limítrofes em `sstCalculations.ts`).

### 1.3 Risco de Mutação (Combate a Falsos Positivos)
Mesmo onde já existem testes, cobertura de linha (`v8`) não garante que asserções validem invariantes de segurança e negócio. Foi criado o arquivo [stryker.config.mjs](file:///c:/Users/victo/OneDrive/Documentos/GitHub/Base-de-Conheciento-V2/apps/web/stryker.config.mjs) direcionado exclusivamente aos **7 módulos de maior risco de mutação**:
- `src/features/institutional/utils/sstCalculations.ts` (cálculos financeiros/normativos SST)
- `src/features/articles/sanitize-html.ts` (sanitização XSS)
- `src/lib/security-headers.ts` (CSP e cabeçalhos HTTP de segurança)
- `src/features/auth/redirect.ts` e `src/features/auth/return-guard.ts` (prevenção de Open Redirect)
- `src/features/auth/config.ts` e `src/proxy.ts` (roteamento e proteção de rotas privadas)

**Meta recomendada:** Mutation Score mínimo de **65% (`break`)**, alvo **70% (`low`)** e excelência **≥ 85% (`high`)**. Para executar após instalar os pacotes de mutação em `apps/web`:
```bash
npm install --save-dev @stryker-mutator/core @stryker-mutator/vitest-runner --workspace=apps/web
npx --workspace=apps/web stryker run
```

---

## Pilar 2: Qualidade Interna (Testes de Unidade e Integração)

### 2.1 Ciclo de Feedback (Fast Feedback)
Na execução completa observada de `vitest run` em `apps/web`:
- **Resultado:** `50` arquivos de teste aprovados, `495` testes aprovados.
- **Duração total observada:** **76.44s** (com breakdown `environment 56%`, `setup 15%`, `tests 14%`, `import 12%`, `transform 3%`, `worker 1%`).
- **Gargalo raiz identificado:** O log de telemetria apontou **`jsdom was created 50 times · 79.88s total, 56% of tracked time`**. Todos os 50 arquivos — inclusive ~19 arquivos `.test.ts` puros sem DOM — inicializam uma instância pesada de `jsdom`.
- **Impacto no Shift-Left:** Por levar quase 1,5 minuto, o desenvolvedor não executa a suíte a cada save e o hook `.husky/pre-commit` executa apenas `npx lint-staged` (sem `typecheck` nem testes unitários relacionados).

**Plano de Aceleração Imediata:**
1. **`happy-dom` já está instalado** em `apps/web/package.json` (`20.14.5`). Migrar o ambiente padrão de `jsdom` para `happy-dom` (ou usar `// @vitest-environment node` / `environmentMatchGlobs` para `**/*.test.ts` puros) reduz drasticamente o overhead de `environment 56%`.
2. Configurar **pre-commit inteligente** no `.husky/pre-commit`: rodar `npx lint-staged` + `vitest related --run` apenas nos arquivos modificados no commit, mantendo o feedback local abaixo de ~5–10 segundos.

### 2.2 Isolamento e Flaky Tests (Testes Instáveis)
Durante a auditoria dos arquivos e saídas de execução, foram identificados **3 focos concretos de instabilidade / acoplamento**:
1. **Atualizações de estado assíncrono fora de `act(...)`:** `identity.test.ts` (`useUsernameAvailability`) e `lazyMount.test.tsx` emitem avisos de `not wrapped in act(...)` durante a execução, sinal de timers/promises pendentes após unmount ou falta de `waitFor` / `vi.useFakeTimers()` determinísticos.
2. **Acoplamento ao sistema de arquivos externo no teste de frontend:** `institutionalPages.test.tsx` lê `../api/backend/core/config.py` via `fs` diretamente do disco, acoplando a suíte unitária web à existência relativa do diretório irmão de backend. Deve ser substituído por contrato versionado ou mock controlado em ambiente isolado de CI.
3. **Cold-start de desenvolvimento no Playwright:** `apps/web/playwright.config.ts` usa `webServer.command = 'npm run dev'` (Next.js Turbopack sob demanda, timeout 60s), comportamento já sinalizado em [TESTES.md](file:///c:/Users/victo/OneDrive/Documentos/GitHub/Base-de-Conheciento-V2/docs/TESTES.md) como fonte de timeouts em rotas compiladas no primeiro acesso. Em CI/Staging deve-se utilizar `npm run build` + `npm run start` (ou URL já implantada).

---

## Pilar 3: Qualidade Externa e Regras de Negócio (E2E & Aceitação)

### 3.1 Diagnóstico do Playwright Atual
Existem 13 specs em `apps/web/e2e/`, porém o job `e2e` em [ci-quality-gates.yml](file:///c:/Users/victo/OneDrive/Documentos/GitHub/Base-de-Conheciento-V2/.github/workflows/ci-quality-gates.yml) está restrito a `workflow_dispatch` devido a **drift funcional e de baselines** identificado na auditoria:
- **`e2e/critical-flows.spec.ts` (Drift de Rotas e Seletores):** Continua testando `/` como se fosse o catálogo de artigos (`Pesquisar artigos`, `#nav-drawer`, `Filtrar por módulo eSocial`, `Salvar "..." na lista de leitura`). Na arquitetura atual, `/` é a **Landing Institucional** (`InstitutionalLandingPage`) e rotas de catálogo/leitura (`/artigos`, `/artigo/:path*`, `/minha-lista`, `/conta`, `/admin`) são protegidas por [proxy.ts](file:///c:/Users/victo/OneDrive/Documentos/GitHub/Base-de-Conheciento-V2/apps/web/src/proxy.ts), redirecionando usuários não autenticados para `/login`.
- **`e2e/accessibility.spec.ts` (Cobertura Incompleta):** Desabilita a regra `color-contrast` na rota `/` e navega para `/minha-lista` sem autenticar sessão (testando na prática o redirect para `/login`, não a lista autenticada).
- **`e2e/visual-regression.spec.ts` (Incompatibilidade SO):** Os snapshots versionados possuem apenas sufixos `*-win32.png`, falhando deterministicamente em runners Linux (`ubuntu-latest`) onde o sufixo esperado é `*-linux.png`.

### 3.2 Jornadas Críticas que Devem Garantir Critérios de Aceite
1. **Jornada 1 — Aquisição Pública, SEO/AEO e Simulador SST (`/` → `/sobre` → `/login`):**
   - Carregamento sem erros de console/HTTP, abertura do acordeão FAQ (`FaqAccordionSection`), validação dos cálculos no simulador SST (`EsocialComplianceAnalytics`), banner de consentimento LGPD/cookies e navegação até `/termos`, `/privacidade` e `/login`.
2. **Jornada 2 — Barreira de Segurança e Autenticação (`proxy.ts` + `/login` → `/artigos` → `/artigo/[id]`):**
   - Garantir que acessos anônimos a `/artigos`, `/minha-lista`, `/conta` e `/admin` redirecionam com preservação segura de retorno (`return-guard.ts`), rejeitando Open Redirects externos; e validar fluxo autenticado completo via `storageState` no `/artigos`.
3. **Jornada 3 — Retenção & Gestão Pessoal (`/minha-lista` & `/conta`):**
   - Salvar/remover artigo na lista de leitura, acompanhar meta de leitura e garantir conformidade WCAG 2.1 AA (incluindo `color-contrast`) após autenticação.

---

## Pilar 4: Requisitos Não Funcionais (Performance, Carga e Resiliência)

Até esta auditoria, o repositório possuía apenas `apps/web/scripts/perf-probe.mjs` (sonda local de FPS/DOM), sem testes automatizados de concorrência HTTP, vazão ou saturação.

Foi desenvolvido o script base em Grafana K6: [tests/performance/k6-load-test.js](file:///c:/Users/victo/OneDrive/Documentos/GitHub/Base-de-Conheciento-V2/tests/performance/k6-load-test.js).

### 4.1 Cenários e Rampas de Saturação
- **`smoke`:** `5 VUs` (30s) — validação rápida de saúde pós-deploy.
- **`load`:** `50 → 100 VUs` (2m20s) — capacidade nominal contínua.
- **`stress` (padrão):** Rampa em 3 patamares conforme especificação — **`100 VUs` → `500 VUs` → `1000 VUs`** + rampa de recuperação (`cool-down`), exercitando:
  1. Páginas públicas SSR (`/`, `/sobre`, `/login`, `/termos`, `/privacidade`);
  2. Artefatos de rastreabilidade SEO/AEO (`/robots.txt`, `/sitemap.xml`, `/llms.txt`);
  3. Fronteira de autenticação e proxy (`/api/session` com `http.expectedStatuses({ min: 200, max: 399 }, 401)` para não distorcer `http_req_failed`, e `/artigos` validando redirecionamento sem HTTP 5xx).

### 4.2 SLOs e Métricas Coletadas (`handleSummary`)
- **Taxa de Erro de Servidor (`http_5xx_rate` & `http_5xx_total`):** `< 1%` (`rate<0.01`).
- **Throughput (RPS):** Medido via `http_reqs.rate`.
- **Latência por Segmento (P90, P95, P99):**
  - Páginas (`type:page`): `P90 < 400ms`, `P95 < 600ms`, `P99 < 1200ms`.
  - API/Sessão (`type:api`): `P90 < 250ms`, `P95 < 400ms`, `P99 < 800ms`.
- Exportação automática de resumo formatado no terminal e JSON bruto em `k6-summary.json`.

---

## Pilar 5: Orquestração de Quality Gates no Pipeline de CI/CD

Para viabilizar a cultura **Shift-Left** sem travar a velocidade de entrega diária, os gatilhos são separados em três cadências complementares entre [ci-quality-gates.yml](file:///c:/Users/victo/OneDrive/Documentos/GitHub/Base-de-Conheciento-V2/.github/workflows/ci-quality-gates.yml) (já existente) e [qa-nightly-and-staging.yml](file:///c:/Users/victo/OneDrive/Documentos/GitHub/Base-de-Conheciento-V2/.github/workflows/qa-nightly-and-staging.yml) (criado agora):

```mermaid
flowchart LR
    DEV["Commit Local (.husky)"] -->|"lint-staged + testes relacionados"| PR["Pull Request / Push (ci-quality-gates.yml)"]
    PR -->|"Gate 1: Lint + Typecheck + Vitest >= 70% + Build + Audit"| MERGE["Merge na Main"]
    MERGE -->|"Deploy Homologacao (deployment_status)"| STG["Staging Smoke E2E (qa-nightly-and-staging.yml)"]
    CRON["Agendamento Nightly 03:00 UTC"] -->|"Carga 100->500->1000 VUs + AEO/API"| K6["K6 Summary & SLO Check"]
```

### Matriz de Quality Gates

| Estágio | Gatilho | Verificações Executadas | Critério de Bloqueio (Gate) |
| --- | --- | --- | --- |
| **Local (Shift-Left)** | `pre-commit` (`.husky`) | `lint-staged` (`prettier`, `markdownlint`) + recomendado `vitest related --run` | Impede commit com erro de formatação ou quebra imediata de unidade |
| **Commit / PR** | `push` / `pull_request` (`ci-quality-gates.yml`) | `npm run lint`, `npm run typecheck`, `npm run test:coverage`, `npm run build`, `npm audit --audit-level=high`, varredura de segredos | **Bloqueia merge** se qualquer teste falhar, cobertura global cair abaixo de 70% ou build quebrar |
| **Deploy (Homologação)** | `deployment_status == success` ou manual (`qa-nightly-and-staging.yml`) | Smoke Suite Playwright (`e2e/auth-security.spec.ts` e `e2e/accessibility.spec.ts`) contra `STAGING_URL` | Alerta regressão funcional/segurança/A11y no ambiente isolado e publica relatório HTML |
| **Nightly (Fora do Horário)** | `cron: '0 3 * * *'` (`qa-nightly-and-staging.yml`) | Grafana K6 (`tests/performance/k6-load-test.js`) + CodeQL semanal (`codeql.yml`) | Falha o job se `http_5xx_rate >= 1%` ou se P90/P95/P99 violarem o SLO |

---

## Plano de Ação Priorizado (Backlog Técnico)

1. **Curto Prazo (Semana 1 — Fast Feedback & Confiabilidade):**
   - Trocar `environment` em `apps/web/vitest.config.ts` para `happy-dom` (com `node` para testes sem DOM) e adicionar `npx vitest related --run` ao `.husky/pre-commit`.
   - Corrigir avisos `act(...)` em `identity.test.ts` e `lazyMount.test.tsx`, e remover leitura em disco de `../api/backend/core/config.py` em `institutionalPages.test.tsx`.
2. **Médio Prazo (Semanas 2–3 — Pontos Cegos & E2E):**
   - Criar testes de fronteira/erro para `/api/session`, `/api/audit-logs`, `companies.ts`, `company-actions.ts`, `db-article-mapper.ts` e `FaqAccordionSection.tsx`.
   - Atualizar `apps/web/e2e/critical-flows.spec.ts` para refletir `/` (institucional) e `/artigos` (autenticado), reabilitar `color-contrast` e autenticar sessão antes de `/minha-lista` em `accessibility.spec.ts`, e gerar baselines `-linux.png` para `visual-regression.spec.ts`.
   - Configurar a variável de repositório `STAGING_URL` no GitHub Actions para ativar automaticamente o job `staging-smoke-e2e`.
3. **Contínuo (Semana 4+ — Mutação & Saturação):**
   - Instalar `@stryker-mutator/core` e `@stryker-mutator/vitest-runner` em `apps/web` e rodar `npx stryker run` sobre os 7 módulos críticos definidos em `stryker.config.mjs`.
   - Calibrar os limites de `P95`/`P99` do `k6-load-test.js` com base nos primeiros relatórios `nightly-k6-summary` gerados contra homologação.
