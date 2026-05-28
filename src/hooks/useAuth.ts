"use client";

import { useEffect, useState } from "react";
import { onAuthChange, dbGet, dbSet } from "@/lib/firebase";
import { DEFAULT_MMR } from "@/constants";
import type { User } from "@/types";

interface AuthState {
  user:     User | null;
  loading:  boolean;
  setUser:  (u: User) => void;
}

export function useAuth(): AuthState {
  const [user, setUser]     = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthChange(async (fbUser) => {
      if (fbUser) {
        const existing = await dbGet<User>(`users/${fbUser.uid}`);
        if (existing) {
          setUser(existing);
        } else {
          // First sign-in — create a profile
          const newUser: User = {
            uid:           fbUser.uid,
            email:         fbUser.email ?? "",
            displayName:   fbUser.displayName ?? fbUser.email?.split("@")[0] ?? "Player",
            role:          "player",
            mmr:           DEFAULT_MMR,
            peakMmr:       DEFAULT_MMR,
            wins:          0,
            losses:        0,
            streak:        0,
            bestStreak:    0,
            clubId:        null,
            avatar:        fbUser.photoURL ?? null,
            region:        "",
            ratingHistory: [DEFAULT_MMR],
            createdAt:     Date.now(),
          };
          await dbSet(`users/${fbUser.uid}`, newUser);
          await dbSet(`rankings/${fbUser.uid}`, {
            uid:         fbUser.uid,
            displayName: newUser.displayName,
            mmr:         DEFAULT_MMR,
            wins:        0,
            losses:      0,
            rank:        "Beginner",
            avatar:      newUser.avatar,
            updatedAt:   Date.now(),
          });
          setUser(newUser);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return unsub;
  }, []);

  return { user, loading, setUser };
}
