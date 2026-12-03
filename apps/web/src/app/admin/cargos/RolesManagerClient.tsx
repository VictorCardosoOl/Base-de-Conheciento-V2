'use client';

import React, { useState } from 'react';
import { CompanyRoleItem } from '@/features/auth/roles-client';
import { createRoleAction, updateRoleAction, deleteRoleAction } from './actions';
import { Plus, Users, Edit3, Trash2, CheckCircle2, Shield } from 'lucide-react';

const AVAILABLE_PERMISSIONS = [
  {
    category: 'Procedimentos e Artigos',
    items: [
      { code: 'articles:read', label: 'Leitura de Artigos', desc: 'Permite consultar a base de conhecimento' },
      { code: 'articles:create', label: 'Criar Procedimentos', desc: 'Elaborar novos procedimentos técnicos internos' },
      { code: 'articles:edit', label: 'Editar Conteúdo', desc: 'Modificar procedimentos existentes da empresa' },
      { code: 'articles:delete', label: 'Excluir Conteúdo', desc: 'Remover procedimentos obsoletos' },
      { code: 'articles:export_pdf', label: 'Exportar / Imprimir PDF', desc: 'Gerar cartilhas e manuais em PDF' },
    ],
  },
  {
    category: 'Módulos Temáticos de SST',
    items: [
      { code: 'module:esocial', label: 'Módulo eSocial', desc: 'Acesso a rotinas e eventos S-2210/S-2220/S-2240' },
      { code: 'module:gro', label: 'Módulo GRO / PGR', desc: 'Acesso ao gerenciamento de riscos ocupacionais' },
      { code: 'module:eventos', label: 'Módulo Eventos', desc: 'Acesso aos guias práticos de eventos' },
      { code: 'module:informacoes', label: 'Módulo Informações Gerais', desc: 'Acesso às NRs, CAT, PPP e legislação' },
      { code: 'module:ti', label: 'Módulo TI / Integrações', desc: 'Acesso à documentação técnica e de sistemas' },
    ],
  },
  {
    category: 'Gestão e Auditoria',
    items: [
      { code: 'users:manage', label: 'Gerenciar Colaboradores', desc: 'Cadastrar, inativar e resetar senhas da equipe' },
      { code: 'analytics:view', label: 'Visualizar Telemetria', desc: 'Relatórios de adoção e tempo de leitura da equipe' },
      { code: 'roles:manage', label: 'Gerenciar Perfis', desc: 'Criar e parametrizar cargos e permissões' },
    ],
  },
];

export function RolesManagerClient({
  initialRoles,
  companyId,
}: {
  initialRoles: CompanyRoleItem[];
  companyId?: string | null;
}) {
  const [roles, setRoles] = useState<CompanyRoleItem[]>(initialRoles);
  const [editingRole, setEditingRole] = useState<CompanyRoleItem | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formDefault, setFormDefault] = useState(false);
  const [formPerms, setFormPerms] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startCreate = () => {
    setEditingRole(null);
    setFormName('');
    setFormDesc('');
    setFormDefault(false);
    setFormPerms(['articles:read', 'articles:export_pdf', 'module:esocial', 'module:gro', 'module:informacoes']);
    setError(null);
    setIsCreating(true);
  };

  const startEdit = (role: CompanyRoleItem) => {
    setIsCreating(false);
    setEditingRole(role);
    setFormName(role.name);
    setFormDesc(role.description || '');
    setFormDefault(role.is_default);
    setFormPerms(role.permissions);
    setError(null);
  };

  const togglePermission = (code: string) => {
    setFormPerms((prev) =>
      prev.includes(code) ? prev.filter((p) => p !== code) : [...prev, code]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      setError('O nome do cargo é obrigatório.');
      return;
    }
    setLoading(true);
    setError(null);

    try {
      if (isCreating) {
        const res = await createRoleAction(companyId, {
          name: formName,
          description: formDesc || undefined,
          is_default: formDefault,
          permissions: formPerms,
        });
        if (!res.ok) {
          throw new Error('Falha ao criar o perfil na empresa.');
        }
        setRoles((prev) => [...prev, res.value]);
        setIsCreating(false);
      } else if (editingRole) {
        const res = await updateRoleAction(editingRole.id, companyId, {
          name: formName,
          description: formDesc || undefined,
          is_default: formDefault,
          permissions: formPerms,
        });
        if (!res.ok) {
          throw new Error('Falha ao atualizar as permissões do perfil.');
        }
        setRoles((prev) =>
          prev.map((r) => (r.id === editingRole.id ? res.value : r))
        );
        setEditingRole(null);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao processar.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (roleId: string) => {
    if (!confirm('Deseja realmente excluir este perfil? Esta ação não pode ser desfeita.')) return;
    setLoading(true);
    try {
      const res = await deleteRoleAction(roleId, companyId);
      if (!res.ok) {
        throw new Error('Não foi possível excluir o perfil (verifique se há colaboradores vinculados).');
      }
      setRoles((prev) => prev.filter((r) => r.id !== roleId));
      if (editingRole?.id === roleId) setEditingRole(null);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Erro ao excluir');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold text-text-main flex items-center gap-2">
          <Shield size={18} className="text-accent" /> Perfis Ativos ({roles.length})
        </h2>
        <button
          type="button"
          onClick={startCreate}
          className="ui-btn ui-btn--sm ui-btn--primary flex items-center gap-1.5"
        >
          <Plus size={15} /> Novo Cargo / Perfil
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {roles.map((role) => (
          <div
            key={role.id}
            className={`p-5 rounded-lg border transition-all ${
              editingRole?.id === role.id
                ? 'border-accent bg-accent/5'
                : 'border-[var(--border-hairline)] bg-[var(--bg-paper)] dark:bg-[var(--bg-island)]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-text-main flex items-center gap-2">
                  {role.name}
                  {role.is_default && (
                    <span className="ui-badge text-[10px] tracking-wider uppercase font-semibold">
                      Padrão
                    </span>
                  )}
                </h3>
                <p className="text-xs text-text-muted mt-1">
                  {role.description || 'Sem descrição cadastrada'}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => startEdit(role)}
                  className="p-1.5 text-text-muted hover:text-text-main rounded hover:bg-[var(--bg-elevated)]"
                  title="Editar perfil"
                >
                  <Edit3 size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(role.id)}
                  className="p-1.5 text-red-500 hover:text-red-700 rounded hover:bg-red-50 dark:hover:bg-red-950/20"
                  title="Excluir perfil"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-[var(--border-hairline)] flex items-center justify-between text-xs text-text-muted">
              <span className="flex items-center gap-1.5">
                <Users size={14} /> {role.users_count} usuário(s)
              </span>
              <span>{role.permissions.length} permissões ativas</span>
            </div>
          </div>
        ))}
      </div>

      {(isCreating || editingRole) && (
        <form
          onSubmit={handleSave}
          className="mt-8 p-6 rounded-lg border border-[var(--border)] bg-[var(--bg-paper)] dark:bg-[var(--bg-island)] space-y-6"
        >
          <div className="flex justify-between items-center border-b border-[var(--border-hairline)] pb-4">
            <h3 className="font-semibold text-text-main">
              {isCreating ? 'Cadastrar Novo Perfil' : `Parametrizar Permissões: ${editingRole?.name}`}
            </h3>
            <button
              type="button"
              onClick={() => {
                setIsCreating(false);
                setEditingRole(null);
              }}
              className="text-xs text-text-muted hover:text-text-main"
            >
              Cancelar
            </button>
          </div>

          {error && (
            <div className="p-3 text-sm bg-red-50 text-red-700 dark:bg-red-950/20 rounded border border-red-200">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="ui-field">
              <span className="ui-label">Nome do Cargo / Perfil *</span>
              <input
                className="ui-input"
                type="text"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="Ex: Auditor Interno, Técnico de Segurança, Médico"
                required
              />
            </label>

            <label className="ui-field">
              <span className="ui-label">Descrição da Função</span>
              <input
                className="ui-input"
                type="text"
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                placeholder="Ex: Responsável por conferir eventos de SST e POPs"
              />
            </label>
          </div>

          <div>
            <label className="flex items-center gap-2 cursor-pointer text-sm text-text-main">
              <input
                type="checkbox"
                checked={formDefault}
                onChange={(e) => setFormDefault(e.target.checked)}
                className="rounded border-[var(--border)]"
              />
              Definir como perfil padrão para novos colaboradores cadastrados nesta empresa
            </label>
          </div>

          <div className="space-y-4 pt-4 border-t border-[var(--border-hairline)]">
            <h4 className="text-sm font-semibold text-text-main">
              Matriz de Permissões Atômicas
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {AVAILABLE_PERMISSIONS.map((group) => (
                <div key={group.category} className="space-y-3">
                  <h5 className="text-xs font-bold uppercase tracking-wider text-text-muted">
                    {group.category}
                  </h5>
                  <div className="space-y-2">
                    {group.items.map((perm) => {
                      const checked = formPerms.includes(perm.code);
                      return (
                        <div
                          key={perm.code}
                          onClick={() => togglePermission(perm.code)}
                          className={`p-3 rounded border text-xs cursor-pointer select-none transition-all flex items-start gap-2.5 ${
                            checked
                              ? 'border-accent bg-accent/5 text-text-main'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)]/50 text-text-muted hover:border-[var(--border)]'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {}} // tratado no onClick do container
                            className="mt-0.5 rounded border-[var(--border)]"
                          />
                          <div>
                            <p className="font-semibold">{perm.label}</p>
                            <p className="text-[11px] opacity-80 mt-0.5">{perm.desc}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={() => {
                setIsCreating(false);
                setEditingRole(null);
              }}
              className="ui-btn ui-btn--sm ui-btn--ghost"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="ui-btn ui-btn--sm ui-btn--primary flex items-center gap-1.5"
            >
              <CheckCircle2 size={15} />
              {loading ? 'Salvando...' : 'Salvar Perfil'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
