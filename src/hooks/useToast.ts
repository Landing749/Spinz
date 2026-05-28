"use client";

import { useCallback, useState } from "react";
import { uid6 } from "@/lib/utils";

export type ToastType = "ok" | "err" | "info";

export interface ToastItem {
  id:   string;
  msg:  string;
  type: ToastType;
}

export function useToast() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const toast = useCallback((msg: string, type: ToastType = "ok") => {
    setToasts((prev) => [...prev, { id: uid6(), msg, type }]);
  }, []);

  const remove = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return { toasts, toast, removeToast: remove };
}
