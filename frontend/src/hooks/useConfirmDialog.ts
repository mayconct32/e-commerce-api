import { useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent } from 'react';

/**
 * Gerencia foco e teclado de um diálogo de confirmação inline:
 * foca o botão de cancelar ao abrir, prende o Tab dentro do diálogo,
 * fecha com Escape e devolve o foco ao gatilho (ou ao fallback) ao fechar.
 */
export function useConfirmDialog(
  openKey: string | null,
  onClose: () => void,
  triggerId: string,
  fallbackId?: string,
) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const lastTriggerId = useRef(triggerId);
  const wasOpen = useRef(false);

  useEffect(() => {
    const isOpen = openKey !== null;
    if (isOpen) {
      lastTriggerId.current = triggerId;
      wasOpen.current = true;
      cancelRef.current?.focus();
      return;
    }
    if (wasOpen.current) {
      wasOpen.current = false;
      const trigger = document.getElementById(lastTriggerId.current);
      if (trigger) {
        trigger.focus();
      } else if (fallbackId) {
        document.getElementById(fallbackId)?.focus();
      }
    }
  }, [openKey, triggerId, fallbackId]);

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusables = dialogRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    if (!focusables || focusables.length === 0) return;
    const first = focusables[0]!;
    const last = focusables[focusables.length - 1]!;
    const active = document.activeElement;
    if (!dialogRef.current?.contains(active)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
      return;
    }
    if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return { dialogRef, cancelRef, handleKeyDown };
}
