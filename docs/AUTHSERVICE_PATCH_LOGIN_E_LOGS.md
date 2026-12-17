# Patch Backend — AuthService (`apps/api`) para Login por Usuário, Código Provisório por E-mail e Logs Centralizados

O frontend (`apps/web`) já está 100% preparado para:
1. **Login com E-mail ou Nome de Usuário (`POST /auth/login`)**
2. **Login sem senha com Código Provisório por E-mail (`POST /auth/login/code/request` e `POST /auth/login/code/verify`)**
3. **Timeout automático após 1 hora de inatividade (`InactivityLogoutGuard`)**
4. **Registro e consulta de Logs de Auditoria para Administradores (`/admin/logs` + `/api/audit-logs`)**

Como o serviço `api-auth-service-1` roda a partir do repositório separado (`Base_de_Conhecimento/apps/api`), aplique as mudanças abaixo no código Python dele e reconstrua a imagem Docker quando quiser ativar o login por username/código diretamente no backend.

---

## 1. Aceitar Email OU Username em `POST /auth/login`

### `backend/repositories/user_repository.py`
Adicione o lookup por `username` e o método unificado `get_by_identifier`:

```python
def get_by_username(self, username: str) -> User | None:
    return self._db.scalar(select(User).where(User.username == normalize_username(username)))

def get_by_identifier(self, identifier: str) -> User | None:
    cleaned = identifier.strip()
    if "@" in cleaned:
        return self.get_by_email(cleaned)
    return self.get_by_username(cleaned)
```

### `backend/services/auth_service.py`
Em `AuthService._authenticate(self, identifier: str, password: str) -> User`:
- Troque `user = self._users.get_by_email(email)` por `user = self._users.get_by_identifier(identifier)`.
- Preserve exatamente o `verify_against_dummy(password)` para não criar canal lateral de enumeração e use `normalize_email(identifier)` (ou `identifier.strip().lower()`) na chave do `rate_limiter`.

---

## 2. Login por Código Provisório Enviado por E-mail (`OTP 6 dígitos`)

### `backend/models/account_token.py` + Migração Alembic
Adicione o novo propósito ao `AccountTokenPurpose`:

```python
class AccountTokenPurpose(StrEnum):
    PASSWORD_RESET = "password_reset"  # noqa: S105
    EMAIL_VERIFICATION = "email_verification"
    EMAIL_LOGIN_CODE = "email_login_code"  # noqa: S105
```

Atualize a constraint `CheckConstraint` (`purpose_valid`) via Alembic para incluir `'email_login_code'`.

### `backend/services/account_service.py`
Crie os métodos de solicitação e validação do código provisório (TTL de 10 minutos, código numérico de 6 dígitos usando `secrets.randbelow(1_000_000)`, armazenado apenas via hash SHA-256 em `account_tokens`):

```python
def request_email_login_code(self, email: str) -> OutgoingEmail | None:
    # 1. Rate-limit por e-mail normalizado
    # 2. Busca usuário ativo; se não existir ou estiver inativo, retorna None silenciosamente
    # 3. Invalida códigos anteriores com purpose=EMAIL_LOGIN_CODE do mesmo user_id
    # 4. Gera code = f"{secrets.randbelow(1_000_000):06d}", salva hash SHA-256 com TTL = 10 min
    # 5. Retorna OutgoingEmail(to=user.email, subject="Seu código de acesso — Base SST", text=f"Código provisório: {code}\nVálido por 10 minutos.")
```

```python
def verify_email_login_code(self, email: str, code: str) -> User:
    # 1. Busca usuário ativo por email + token válido (purpose=EMAIL_LOGIN_CODE, used_at IS NULL, expires_at > now)
    # 2. Compara SHA-256(code.strip()) em tempo constante (hmac.compare_digest)
    # 3. Marca used_at = now (e email_verified_at = email_verified_at or now)
    # 4. Retorna user para AuthService.start_session(user, client)
```

### `backend/schemas/user_schemas.py` e `backend/api/auth_routes.py`
Adicione os schemas e endpoints já esperados pelo frontend (`apps/web/src/features/auth/client.ts`):

- **`POST /auth/login/code/request`** (`{ "email": EmailStr }`) → sempre responde `202 Accepted` e envia o e-mail em `BackgroundTasks` via `deliver(email_sender, msg)`.
- **`POST /auth/login/code/verify`** (`{ "email": EmailStr, "code": str }`) → autentica o código, abre sessão (`auth_service.start_session(user, client)`), chama `set_auth_cookies(response, tokens, settings)` e devolve `200 AuthResponse`.

---

## 3. Auditoria no Banco Centralizado (Opcional)

Atualmente o `apps/web` já persiste os eventos em disco (`.data/audit-logs.ndjson`) via `/api/audit-logs` com painel restrito em `/admin/logs` (`role == 'admin'`). Caso deseje centralizar também no PostgreSQL (`app_auth.audit_logs`), crie a tabela de auditoria append-only no `AuthService` com endpoint `GET /admin/audit-logs` protegido por `Depends(require_role(Role.ADMIN))`.
