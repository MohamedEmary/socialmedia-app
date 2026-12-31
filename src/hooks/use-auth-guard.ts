"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/lib/Redux/ReduxStore";

export type AuthGuardMode = "protected" | "guest";

export function useAuthGuard(mode: AuthGuardMode) {
  const isAuth = useAppSelector((state) => state.auth.isAuth);
  const router = useRouter();

  useEffect(() => {
    if (mode === "protected" && !isAuth) {
      router.replace("/login");
    } else if (mode === "guest" && isAuth) {
      router.replace("/");
    }
  }, [isAuth, mode, router]);

  return isAuth;
}
