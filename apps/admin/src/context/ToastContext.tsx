import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import clsx from "clsx";

type ToastTone = "success" | "error" | "info";

type ShowToastParams = {
  message: string;
  tone?: ToastTone;
  durationMs?: number;
};

type ToastRecord = {
  id: string;
  message: string;
  tone: ToastTone;
  durationMs: number;
};

interface ToastContextValue {
  showToast: (params: ShowToastParams) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const DEFAULT_DURATION_MS = 3000;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastRecord[]>([]);
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const removeToast = useCallback((id: string) => {
    setToasts((previous) => previous.filter((toast) => toast.id !== id));
    const timer = timers.current[id];
    if (timer) {
      clearTimeout(timer);
      delete timers.current[id];
    }
  }, []);

  const showToast = useCallback(
    (params: ShowToastParams) => {
      const id = generateToastId();
      const toast: ToastRecord = {
        id,
        message: params.message,
        tone: params.tone ?? "info",
        durationMs: params.durationMs ?? DEFAULT_DURATION_MS,
      };
      setToasts((previous) => [...previous, toast]);
      timers.current[id] = setTimeout(() => removeToast(id), toast.durationMs);
    },
    [removeToast]
  );

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={removeToast} />
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider.");
  }
  return context;
}

function ToastViewport({
  toasts,
  onDismiss,
}: {
  toasts: ToastRecord[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) {
    return null;
  }
  return (
    <div className="pointer-events-none fixed top-4 right-4 z-[1000] flex flex-col gap-3">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={clsx(
            "pointer-events-auto flex min-w-[280px] max-w-sm items-start gap-3 rounded-lg border px-4 py-3 shadow-lg transition-transform",
            toast.tone === "success" && "border-emerald-400 bg-white text-emerald-700",
            toast.tone === "error" && "border-red-400 bg-white text-red-700",
            toast.tone === "info" && "border-black/10 bg-white text-[#121212]"
          )}
        >
          <div className="flex-1 text-sm font-medium leading-5">{toast.message}</div>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            className="rounded border border-transparent px-1 py-0.5 text-xs font-semibold uppercase tracking-wide text-[#121212]/70 transition hover:text-[#121212]"
          >
            Close
          </button>
        </div>
      ))}
    </div>
  );
}

function generateToastId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
