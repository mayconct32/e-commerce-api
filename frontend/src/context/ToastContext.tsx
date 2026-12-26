import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Icon, type IconName } from '../components/ui/Icon';

export type ToastTone = 'success' | 'info' | 'warn' | 'error';

interface Toast {
  id: number;
  message: string;
  tone: ToastTone;
  durationMs: number;
}

interface ToastContextValue {
  pushToast: (message: string, options?: { tone?: ToastTone; durationMs?: number }) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const TONE_ICON: Record<ToastTone, IconName> = {
  success: 'check',
  info: 'info',
  warn: 'alert',
  error: 'alert',
};

const TONE_LABEL: Record<ToastTone, string> = {
  success: 'Sucesso',
  info: 'Informação',
  warn: 'Atenção',
  error: 'Erro',
};

const DEFAULT_DURATION: Record<ToastTone, number> = {
  success: 4000,
  info: 4500,
  warn: 5500,
  error: 6500,
};

function ToastItem({
  toast,
  onDismiss,
}: {
  toast: Toast;
  onDismiss: (id: number) => void;
}) {
  const [paused, setPaused] = useState(false);
  const remainingRef = useRef(toast.durationMs);

  useEffect(() => {
    if (paused) return;
    const startedAt = Date.now();
    const timer = window.setTimeout(() => onDismiss(toast.id), remainingRef.current);
    return () => {
      window.clearTimeout(timer);
      remainingRef.current = Math.max(0, remainingRef.current - (Date.now() - startedAt));
    };
  }, [paused, onDismiss, toast.id]);

  const assertive = toast.tone === 'error' || toast.tone === 'warn';

  return (
    <div
      className={`toast toast--${toast.tone}`}
      role={assertive ? 'alert' : 'status'}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setPaused(false);
        }
      }}
    >
      <span className="toast__icon" aria-hidden="true">
        <Icon name={TONE_ICON[toast.tone]} size={20} />
      </span>
      <div className="toast__body">
        <span className="sr-only">{TONE_LABEL[toast.tone]}: </span>
        <p className="toast__message">{toast.message}</p>
      </div>
      <button
        type="button"
        className="toast__close"
        aria-label="Fechar aviso"
        onClick={() => onDismiss(toast.id)}
      >
        <Icon name="close" size={16} />
      </button>
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const counter = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const pushToast = useCallback<ToastContextValue['pushToast']>((message, options = {}) => {
    const tone = options.tone ?? 'info';
    counter.current += 1;
    const id = counter.current;
    const next: Toast = {
      id,
      message,
      tone,
      durationMs: options.durationMs ?? DEFAULT_DURATION[tone],
    };
    setToasts((current) => [...current.slice(-2), next]);
  }, []);

  const value = useMemo(() => ({ pushToast }), [pushToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-viewport" role="region" aria-label="Avisos do empório">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast deve ser usado dentro de ToastProvider');
  }
  return context;
}
