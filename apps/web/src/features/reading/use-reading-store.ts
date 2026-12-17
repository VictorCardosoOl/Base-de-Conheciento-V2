'use client';

import { useCallback, useSyncExternalStore } from 'react';
import {
  READING_EVENTS,
  ReadingExperienceService,
  type HighlightItem,
  type TypographyPreferences,
} from './reading-experience-service';

export const SSR_DEFAULT_TYPOGRAPHY: TypographyPreferences = {
  fontSize: 'base',
  lineHeight: 'relaxed',
  fontFamily: 'serif',
  measure: 'comfortable',
};

const EMPTY_HIGHLIGHTS: HighlightItem[] = [];

let cachedTypoRaw: string | null = null;
let cachedTypoValue: TypographyPreferences = SSR_DEFAULT_TYPOGRAPHY;

const highlightsCache = new Map<string, { raw: string; items: HighlightItem[] }>();

function subscribeTypography(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(READING_EVENTS.typographyUpdated, onStoreChange);
  window.addEventListener('storage', onStoreChange);
  return () => {
    window.removeEventListener(READING_EVENTS.typographyUpdated, onStoreChange);
    window.removeEventListener('storage', onStoreChange);
  };
}

function getTypographySnapshot(): TypographyPreferences {
  const next = ReadingExperienceService.getTypography();
  const raw = JSON.stringify(next);
  if (raw !== cachedTypoRaw) {
    cachedTypoRaw = raw;
    cachedTypoValue = next;
  }
  return cachedTypoValue;
}

function getServerTypographySnapshot(): TypographyPreferences {
  return SSR_DEFAULT_TYPOGRAPHY;
}

export function useTypographyPreferences(
  override?: TypographyPreferences
): TypographyPreferences {
  const stored = useSyncExternalStore(
    subscribeTypography,
    getTypographySnapshot,
    getServerTypographySnapshot
  );
  return override ?? stored;
}

function subscribeHighlights(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(READING_EVENTS.highlightsUpdated, onStoreChange);
  window.addEventListener('storage', onStoreChange);
  return () => {
    window.removeEventListener(READING_EVENTS.highlightsUpdated, onStoreChange);
    window.removeEventListener('storage', onStoreChange);
  };
}

function getServerHighlightsSnapshot(): HighlightItem[] {
  return EMPTY_HIGHLIGHTS;
}

export function useArticleHighlights(articleId?: string): HighlightItem[] {
  const getSnapshot = useCallback((): HighlightItem[] => {
    if (!articleId) return EMPTY_HIGHLIGHTS;
    const next = ReadingExperienceService.getHighlights(articleId);
    const raw = JSON.stringify(next);
    const existing = highlightsCache.get(articleId);
    if (existing && existing.raw === raw) {
      return existing.items;
    }
    highlightsCache.set(articleId, { raw, items: next });
    return next;
  }, [articleId]);

  return useSyncExternalStore(subscribeHighlights, getSnapshot, getServerHighlightsSnapshot);
}
