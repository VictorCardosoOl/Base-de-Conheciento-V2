from enum import StrEnum


class SystemPermission(StrEnum):
    # Gestão de Artigos / Conteúdo
    ARTICLES_READ = "articles:read"
    ARTICLES_CREATE = "articles:create"
    ARTICLES_EDIT = "articles:edit"
    ARTICLES_DELETE = "articles:delete"
    ARTICLES_EXPORT_PDF = "articles:export_pdf"

    # Acesso a Módulos Temáticos
    MODULE_ESOCIAL = "module:esocial"
    MODULE_GRO = "module:gro"
    MODULE_EVENTOS = "module:eventos"
    MODULE_INFORMACOES = "module:informacoes"
    MODULE_TI = "module:ti"

    # Gestão da Equipe e Telemetria
    USERS_MANAGE = "users:manage"
    ANALYTICS_VIEW = "analytics:view"
    ROLES_MANAGE = "roles:manage"


# Permissões padrão atribuídas ao perfil "Supervisor" de uma empresa
SUPERVISOR_DEFAULT_PERMISSIONS = [perm.value for perm in SystemPermission]

# Permissões padrão para colaboradores comuns (Leitor básico)
COLABORADOR_DEFAULT_PERMISSIONS = [
    SystemPermission.ARTICLES_READ.value,
    SystemPermission.ARTICLES_EXPORT_PDF.value,
    SystemPermission.MODULE_ESOCIAL.value,
    SystemPermission.MODULE_GRO.value,
    SystemPermission.MODULE_EVENTOS.value,
    SystemPermission.MODULE_INFORMACOES.value,
]

