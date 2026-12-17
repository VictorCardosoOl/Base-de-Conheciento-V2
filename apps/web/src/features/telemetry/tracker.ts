'use client';

import { hasUserConsented } from '@/features/consent/consent-storage';

export type TelemetryEventType =
  | 'article_view'
  | 'search_performed'
  | 'search_zero_results'
  | 'highlight_created'
  | 'category_browsed';

export interface TelemetryPayload {
  event_type: TelemetryEventType;
  target_id?: string;
  search_term?: string;
  duration_seconds?: number;
}

/**
 * Envia eventos de telemetria de forma não-bloqueante e resiliente (B2B SaaS).
 * Usa navigator.sendBeacon se suportado, caindo de volta para fetch keepalive.
 */
export function trackTelemetryEvent(payload: TelemetryPayload): void {
  if (typeof window === 'undefined' || !hasUserConsented()) return;

  const body = JSON.stringify(payload);
  const endpoint = '/telemetry/events';

  if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
    const blob = new Blob([body], { type: 'application/json' });
    const queued = navigator.sendBeacon(endpoint, blob);
    if (queued) return;
  }

  // Fallback assíncrono com keepalive
  fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    keepalive: true,
  }).catch(() => {
    // Falha de telemetria é silenciosa e nunca interrompe a navegação do usuário
  });
}

