import { useEffect, type RefObject } from 'react';

/**
 * Hook dedicado à inicialização de blocos Mermaid em artigos
 */
export function useMermaidRenderer(
  htmlContent: string,
  containerRef?: RefObject<HTMLElement | null>
) {
  useEffect(() => {
    if (!htmlContent || !htmlContent.includes('language-mermaid')) return;

    let active = true;

    const initMermaid = async () => {
      try {
        const mermaidModule = await import('mermaid');
        if (!active) return;
        const mermaid = mermaidModule.default;

        mermaid.initialize({
          startOnLoad: false,
          theme: document.documentElement.classList.contains('dark') ? 'dark' : 'default',
          securityLevel: 'strict',
        });

        const scope = containerRef?.current ?? document;
        const nodes = scope.querySelectorAll<HTMLElement>('.language-mermaid');
        if (nodes.length > 0) {
          await mermaid.run({ nodes: Array.from(nodes) });
        }
      } catch (err) {
        if (process.env.NODE_ENV === 'development') {
          console.warn('[mermaid] Falha ao renderizar diagrama:', err);
        }
      }
    };

    const timer = setTimeout(initMermaid, 100);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [htmlContent, containerRef]);
}
