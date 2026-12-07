// Compatibility shim that lets ported react-router-dom code work on TanStack Router.
import {
  Link as TLink,
  useNavigate as useTNavigate,
  useLocation as useTLocation,
  useRouter,
} from "@tanstack/react-router";
import { useCallback, useEffect, type ComponentProps } from "react";

// Loose-typed Link that accepts string `to` like react-router-dom.
export const Link = TLink as unknown as React.ComponentType<
  Omit<ComponentProps<typeof TLink>, "to"> & {
    to: string;
    replace?: boolean;
    children?: React.ReactNode;
  }
>;

export function useNavigate() {
  const nav = useTNavigate();
  return useCallback(
    (to: string | number, opts?: { replace?: boolean }) => {
      if (typeof to === "number") {
        if (typeof window !== "undefined") window.history.go(to);
        return;
      }
      nav({ to: to as any, replace: opts?.replace });
    },
    [nav]
  ) as (to: string | number, opts?: { replace?: boolean }) => void;
}

export function useLocation() {
  const loc = useTLocation();
  return {
    pathname: loc.pathname,
    search: loc.searchStr,
    hash: loc.hash,
    state: (loc as any).state,
  };
}

export function Navigate({ to, replace }: { to: string; replace?: boolean }) {
  const router = useRouter();
  useEffect(() => {
    router.navigate({ to: to as any, replace });
  }, [router, to, replace]);
  return null;
}
