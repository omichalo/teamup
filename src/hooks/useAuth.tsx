"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { User } from "@/types";
import { clearActingBeneficiary } from "@/lib/equipment/acting-beneficiary";
import {
  hasPlayerLikeAccess,
  isAssistantSecretary,
  USER_ROLES,
} from "@/lib/auth/roles";

const AUTH_CHANGED_EVENT = "teamup-auth-changed";

function notifyAuthChanged() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
}

// Stub minimal pour compatibilité avec l'ancien code
// Le nouveau système utilise les cookies HTTP-only côté serveur
export const useAuth = () => {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchUser = useCallback(async () => {
    try {
      const res = await fetch("/api/session/verify");
      if (res.ok) {
        const data = await res.json();
        setUser(data?.user || null);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchUser();
    const sync = () => {
      void fetchUser();
    };
    window.addEventListener(AUTH_CHANGED_EVENT, sync);
    return () => window.removeEventListener(AUTH_CHANGED_EVENT, sync);
  }, [fetchUser]);

  const signOut = async () => {
    const uid = user?.id ?? null;
    await fetch("/api/session", { method: "DELETE", credentials: "include" });
    clearActingBeneficiary(uid);
    setUser(null);
    notifyAuthChanged();
    router.push("/login");
  };

  const refreshUser = async () => {
    setLoading(true);
    await fetchUser();
  };

  const role = user?.role;

  return {
    user,
    firebaseUser: user,
    loading,
    signOut,
    signIn: async () => ({ success: false, error: "Use /login page" }),
    signUp: async () => ({ success: false, error: "Use /signup page" }),
    isAdmin: role === USER_ROLES.ADMIN,
    isSecretary: role === USER_ROLES.SECRETARY,
    isBoardMember: role === USER_ROLES.BOARD_MEMBER,
    isTreasurer: role === USER_ROLES.TREASURER,
    isAssistantSecretary: isAssistantSecretary(role),
    isPlayerLike: hasPlayerLikeAccess(role),
    isCoach: role === USER_ROLES.COACH || role === USER_ROLES.ADMIN,
    isPlayer: role === USER_ROLES.PLAYER,
    refreshUser,
    sendEmailVerification: async () => {},
  };
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  return <>{children}</>;
};
