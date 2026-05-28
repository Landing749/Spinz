"use client";

import { useEffect, useRef, useState } from "react";
import { dbSub } from "@/lib/firebase";
import type { AppData } from "@/types";

const INITIAL_DATA: AppData = {
  users:         {},
  tournaments:   {},
  matches:       {},
  rankings:      {},
  clubs:         {},
  notifications: {},
};

const PATHS = Object.keys(INITIAL_DATA) as (keyof AppData)[];

export function useRealtimeData(uid: string | undefined): AppData {
  const [data, setData] = useState<AppData>(INITIAL_DATA);
  const subs = useRef<(() => void)[]>([]);

  useEffect(() => {
    if (!uid) return;

    // Clear previous subscriptions
    subs.current.forEach((u) => u());
    subs.current = [];

    // Subscribe to every top-level collection
    PATHS.forEach((path) => {
      const unsub = dbSub(path, (val) => {
        setData((prev) => ({ ...prev, [path]: val ?? {} }));
      });
      subs.current.push(unsub);
    });

    // Also watch own user node for instant profile updates
    const userUnsub = dbSub<AppData["users"][string]>(
      `users/${uid}`,
      (val) => {
        if (val) {
          setData((prev) => ({
            ...prev,
            users: { ...prev.users, [uid]: val },
          }));
        }
      }
    );
    subs.current.push(userUnsub);

    return () => subs.current.forEach((u) => u());
  }, [uid]);

  return data;
}
