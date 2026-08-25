// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** Glass Toast：context + 右上角 stack，motion 滑入。 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";

export type ToastVariant = "success" | "error" | "warning";

export interface ToastAPI {
  success(message: string): void;
  error(message: string): void;
  warning(message: string): void;
}

interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
}

const ToastContext = createContext<ToastAPI | null>(null);

const MAX_TOASTS = 3;
const DISMISS_MS = 3000;

const variantClass: Record<ToastVariant, string> = {
  success: "border-[var(--status-ok)]/50 bg-[var(--glass-bg)]/95 text-[var(--text-primary)]",
  error: "border-[var(--status-error)]/50 bg-[var(--glass-bg)]/95 text-[var(--text-primary)]",
  warning: "border-[var(--status-warn)]/50 bg-[var(--glass-bg)]/95 text-[var(--text-primary)]",
};

function ToastStack({ items, onDismiss }: { items: ToastItem[]; onDismiss: (id: string) => void }) {
  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[9999] flex w-full max-w-sm flex-col gap-2">
      <AnimatePresence mode="popLayout">
        {items.map((toast) => (
          <ToastItemView key={toast.id} toast={toast} onDismiss={onDismiss} />
        ))}
      </AnimatePresence>
    </div>
  );
}

function ToastItemView({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: string) => void }) {
  useEffect(() => {
    const timer = window.setTimeout(() => onDismiss(toast.id), DISMISS_MS);
    return () => window.clearTimeout(timer);
  }, [toast.id, onDismiss]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 48, scale: 0.96 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 48, scale: 0.96 }}
      transition={{ type: "spring", stiffness: 420, damping: 32 }}
      className={cn(
        "pointer-events-auto rounded-xl border px-4 py-3 text-sm shadow-lg backdrop-blur-md",
        variantClass[toast.variant],
      )}
    >
      {toast.message}
    </motion.div>
  );
}

export function GlassToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback((message: string, variant: ToastVariant) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setItems((prev) => [...prev.slice(-(MAX_TOASTS - 1)), { id, message, variant }]);
  }, []);

  const api = useMemo<ToastAPI>(
    () => ({
      success: (message) => push(message, "success"),
      error: (message) => push(message, "error"),
      warning: (message) => push(message, "warning"),
    }),
    [push],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <ToastStack items={items} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

export function useToast(): ToastAPI {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within GlassToastProvider");
  }
  return ctx;
}
