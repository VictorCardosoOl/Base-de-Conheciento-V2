'use client';

import React, { useState, useTransition } from 'react';
import { Button } from '@/components/ui/Button';
import { createCompanyAction, type CompanyActionResult } from '@/features/auth/company-actions';
import type { CompanyPlan } from '@/features/auth/companies';
import { Building2, X } from 'lucide-react';

interface CreateCompanyDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function CreateCompanyDialog({ open, onClose, onSuccess }: CreateCompanyDialogProps) {
  const [name, setName] = useState('');
  const [tradeName, setTradeName] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [plan, setPlan] = useState<CompanyPlan>('starter');
  const [maxUsers, setMaxUsers] = useState('10');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [isPending, startTransition] = useTransition();

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    startTransition(async () => {
      const res: CompanyActionResult = await createCompanyAction({
        name,
        tradeName: tradeName || undefined,
        cnpj: cnpj || undefined,
        plan,
        maxUsers: Number(maxUsers) || 10,
        contactEmail: contactEmail || undefined,
        contactPhone: contactPhone || undefined,
      });

      if (res.ok) {
        onSuccess();
        onClose();
      } else {
        if (res.error === 'already_decided') {
          setErrorMsg('Já existe uma empresa cadastrada com este CNPJ.');
        } else if (res.error === 'invalid_input') {
          setErrorMsg('Preencha os campos obrigatórios corretamente.');
        } else {
          setErrorMsg('Não foi possível cadastrar a empresa. Tente novamente.');
        }
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-lg rounded-2xl bg-[var(--bg-paper)] dark:bg-[var(--bg-island)] border border-[var(--border-hairline)] shadow-2xl p-6 sm:p-8 space-y-6">
        <header className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <Building2 size={22} aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-text-main">Cadastrar Empresa Cliente</h2>
              <p className="text-xs text-text-muted">Multi-tenancy SaaS B2B</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 text-text-muted transition-colors"
          >
            <X size={20} aria-hidden="true" />
            <span className="sr-only">Fechar</span>
          </button>
        </header>

        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-sm">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-text-muted mb-1">
              Razão Social *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Confiança Medicina e Segurança do Trabalho Ltda"
              className="ui-input w-full"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">
                Nome Fantasia
              </label>
              <input
                type="text"
                value={tradeName}
                onChange={(e) => setTradeName(e.target.value)}
                placeholder="Ex: Confiança SST"
                className="ui-input w-full"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">
                CNPJ
              </label>
              <input
                type="text"
                value={cnpj}
                onChange={(e) => setCnpj(e.target.value)}
                placeholder="00.000.000/0000-00"
                className="ui-input w-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">
                Plano Contratado *
              </label>
              <select
                value={plan}
                onChange={(e) => setPlan(e.target.value as CompanyPlan)}
                className="ui-input w-full"
              >
                <option value="starter">Starter (até 10 usuários)</option>
                <option value="pro">Pro (até 30 usuários)</option>
                <option value="enterprise">Enterprise (customizado)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">
                Limite de Colaboradores *
              </label>
              <input
                type="number"
                min="1"
                max="5000"
                value={maxUsers}
                onChange={(e) => setMaxUsers(e.target.value)}
                className="ui-input w-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">
                E-mail de Contato
              </label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="adm@empresa.com.br"
                className="ui-input w-full"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">
                Telefone / WhatsApp
              </label>
              <input
                type="text"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="(11) 99999-9999"
                className="ui-input w-full"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--border-hairline)]">
            <Button type="button" variant="ghost" onClick={onClose} disabled={isPending}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={isPending}>
              {isPending ? 'Salvando...' : 'Cadastrar Empresa'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

