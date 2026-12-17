# 🤝 Como contribuir

Guia para quem altera o código ou a documentação deste repositório. Para escrever artigos, veja
[apps/web/docs/INSERCAO_ARTIGOS.md](./apps/web/docs/INSERCAO_ARTIGOS.md).

---

## Fluxo de trabalho

1. Atualize a `main` e crie uma branch a partir dela, com um prefixo que diga o tipo da mudança:
   `feat/`, `fix/`, `docs/`, `test/`, `refactor/` ou `chore/` (ex.: `fix/limite-de-login`).
2. Faça a mudança com os testes correspondentes (seção "Testes").
3. Rode localmente as verificações do serviço que mudou (seção "Antes de abrir o PR").
4. Abra um Pull Request para a `main` descrevendo o que mudou, por quê, como testou e se há algo que
   depende da implantação. Peça revisão de alguém da equipe.
5. Só faça o merge com o CI verde e a revisão aprovada. Não use `push --force` na `main`.

---

## Mensagens de commit

Formato `tipo(escopo): descrição`, em português e no imperativo ou no presente:

```text
fix(auth): limites de login contam só as tentativas que falham
docs(deploy): roteiro do primeiro deploy
feat(conta): botão para sair de todos os dispositivos
```

- Tipos: `feat`, `fix`, `docs`, `test`, `refactor`, `perf`, `build`, `chore`.
- Escopo opcional: a área afetada (`auth`, `conta`, `admin`, `deploy`, `ci`...).
- No corpo, explique o motivo e o efeito quando não for óbvio.
- Um commit por mudança lógica; evite misturar refatoração com correção.

---

## Testes

- Toda correção de defeito vem com um teste que **falha antes** e passa depois.
- **API (`apps/api`):** testes em `apps/api/tests/`, contra um PostgreSQL real. Regressões de autenticação
  ficam em `tests/test_auditoria_autenticacao.py`.
- **Web (`apps/web`):** testes de unidade e de componentes em `apps/web/src/tests/`, organizados por
  domínio (ex.: `src/tests/auth/`, `src/tests/articles/`, `src/tests/motion/`). Fluxos de ponta a ponta em `apps/web/e2e/`.
- Teste instável não se resolve aumentando timeout nem com retry: encontre a causa. Veja
  [docs/TESTES.md](./docs/TESTES.md#instabilidades-conhecidas-e-por-quê).
- Mudou a API do AuthService? Regenere o contrato: `python -m backend.scripts.export_openapi`.

---

## Antes de abrir o PR

| Serviço | Na pasta do serviço |
| --- | --- |
| Web (`apps/web`) | `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` |
| API (`apps/api`) | `ruff check backend migrations tests`, `ruff format --check backend migrations tests`, `mypy`, `pytest` |

Se mudou fluxos de tela, rode também o E2E ([docs/TESTES.md](./docs/TESTES.md#e2e-playwright)).

### Hooks de commit (husky)

O projeto usa hooks e pipelines no repositório raiz; rode manualmente as verificações da tabela acima
antes de abrir um PR (ex.: `npm run check --workspace=apps/web`). Instalar os hooks automáticos e padronizar a formatação estão registrados no
[CHANGELOG](./CHANGELOG.md).

---

## CI

Cada serviço tem o próprio workflow em `.github/workflows/`, que só roda quando a pasta dele muda:

| Workflow | Roda quando muda | O que verifica |
| --- | --- | --- |
| `ci-quality-gates.yml` | `apps/web/` | lint, tipos, testes com cobertura, build, `npm audit` e varredura de segredos; E2E sob demanda |
| `ci-authservice.yml` | `apps/api/` | ruff, mypy, migrations (ida, volta e ida), pytest com cobertura, build da imagem e gitleaks (só os commits do push ou do pull request) |
| `codeql.yml` | `apps/api/` | análise de segurança do código Python |

---

## Segredos

- **Nunca** versione `.env`, `.env.local`, `.env.e2e.local`, a pasta `keys/` ou chaves `.pem`. Os
  `.gitignore` da raiz e de cada serviço já os ignoram; confira com `git status` antes de cada commit.
- Exemplos de configuração vão só no `.env.example` do serviço, com valores fictícios.
- Não coloque token, senha ou chave em mensagens de commit, logs, issues ou documentação.
- Se um segredo for parar no Git, avise a equipe e troque o segredo (apagar o commit não basta).

---

## Documentação

- Mudou um comportamento? Atualize o documento correspondente na mesma mudança
  ([índice](./docs/README.md)).
- Decisão de arquitetura nova: crie um ADR em `docs/adr/` seguindo o formato dos existentes e acrescente-o
  ao [índice dos ADRs](./docs/adr/README.md).
- Textos em português, objetivos, e comandos só depois de executados.

---

## Colaboradores

Quem participa do projeto, as origens que recebem crédito e como pedir a inclusão:
[CONTRIBUTORS.md](./CONTRIBUTORS.md).
