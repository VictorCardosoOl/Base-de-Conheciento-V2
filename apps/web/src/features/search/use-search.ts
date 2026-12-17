import { useMemo, useDeferredValue } from 'react';
import MiniSearch from 'minisearch';

interface UseSearchOptions {
  keys: readonly string[];
  threshold?: number;
}

const normalizeText = (str: string) =>
  str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export function useSearch<T extends object>(
  data: T[],
  query: string,
  options: UseSearchOptions
): T[] {
  // Mantém digitação suave sem travar o event loop
  const deferredQuery = useDeferredValue(query);
  const trimmed = deferredQuery?.trim();
  const fuzzyThreshold = options.threshold ?? 0.3;

  // Assinatura primitiva estável para evitar re-indexação O(N*M) quando `options.keys` é passado inline
  const keysSignature = options.keys.join('\u0000');
  const stableKeys = useMemo(
    () => (keysSignature ? keysSignature.split('\u0000') : []),
    [keysSignature]
  );

  // Constrói e indexa os documentos no MiniSearch com memoização estável
  const miniSearch = useMemo(() => {
    const ms = new MiniSearch<T>({
      fields: stableKeys,
      storeFields: ['id'],
      idField: 'id',
      // Tokenização normalizada (sem acentos) para português e pontuação (hífen separado corretamente)
      tokenize: (str) =>
        normalizeText(str)
          .split(/[\s,./\\_;:!?()[\]"'-]+/)
          .filter(Boolean),
      searchOptions: {
        boost: {
          question: 3,
          category: 2,
          tags: 2,
          searchText: 1,
          answer: 1,
        },
        prefix: true,
        fuzzy: (term) => (term.length > 2 ? fuzzyThreshold : false),
        combineWith: 'OR',
      },
    });

    const seenIds = new Set<string>();
    const indexedData: Array<T & { id: string }> = [];
    data.forEach((item, index) => {
      const record = item as Record<string, unknown>;
      const rawId =
        record.id !== undefined && record.id !== null ? String(record.id) : `item-${index}`;
      const uniqueId = seenIds.has(rawId) ? `${rawId}__dup_${index}` : rawId;
      seenIds.add(uniqueId);
      indexedData.push({
        ...item,
        id: uniqueId,
      });
    });

    ms.addAll(indexedData);
    return {
      engine: ms,
      idMap: new Map(indexedData.map((item) => [item.id, item])),
    };
  }, [data, stableKeys, fuzzyThreshold]);

  const results = useMemo(() => {
    // Guard clause: termo vazio retorna lista completa imediatamente
    if (!trimmed) return data;

    // 1. Busca rápida indexada no MiniSearch (com termo normalizado sem acentos)
    const normalizedQuery = normalizeText(trimmed);
    const searchHits = miniSearch.engine.search(normalizedQuery);
    const hitIds = new Set(searchHits.map((hit) => hit.id));
    const matchedItems: T[] = searchHits
      .map((hit) => miniSearch.idMap.get(hit.id) as T | undefined)
      .filter((item): item is T => item !== undefined);

    // Se a busca indexada já retornou resultados ou o termo for muito curto, evitamos varredura completa cara
    if (matchedItems.length >= 5 || trimmed.length < 3) {
      return matchedItems;
    }

    // 2. Substring fallback sob demanda apenas se a busca indexada retornar poucos resultados
    const fallbackItems = data.filter((item, index) => {
      const record = item as Record<string, unknown>;
      const itemId =
        record.id !== undefined && record.id !== null ? String(record.id) : `item-${index}`;

      // Guard clause: se já foi encontrado pelo MiniSearch, pula
      if (hitIds.has(itemId)) return false;

      return stableKeys.some((key) => {
        const val = record[key];
        if (typeof val === 'string') {
          return normalizeText(val).includes(normalizedQuery);
        }
        if (Array.isArray(val)) {
          return val.some(
            (v) => typeof v === 'string' && normalizeText(v).includes(normalizedQuery)
          );
        }
        return false;
      });
    });

    return [...matchedItems, ...fallbackItems];
  }, [miniSearch, trimmed, data, stableKeys]);

  return results;
}
