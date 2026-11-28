"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/shared/api/errors";
import { queryKeys } from "@/shared/api/query-keys";
import type { ApiErrorBody, LoginRequest, RegisterRequest, SessionUser } from "@/shared/api/types";

type SessionResponse = { user: SessionUser | null };

async function sessionRequest(path: string, init?: RequestInit): Promise<SessionResponse> {
  const res = await fetch(path, {
    ...init,
    credentials: "same-origin",
    headers: init?.body ? { "Content-Type": "application/json" } : undefined,
  });
  if (!res.ok) {
    let body: ApiErrorBody | null = null;
    try {
      body = (await res.json()) as ApiErrorBody;
    } catch {
      // Not JSON.
    }
    throw new ApiError(res.status, body);
  }
  return res.status === 204 ? { user: null } : ((await res.json()) as SessionResponse);
}

/** The signed-in user (or null). Served by this app from cookies, so it is fast. */
export function useSession() {
  const query = useQuery({
    queryKey: queryKeys.session,
    queryFn: () => sessionRequest("/api/session"),
    staleTime: 5 * 60_000,
  });
  const user = query.data?.user ?? null;
  return {
    user,
    isLoading: query.isPending,
    isSignedIn: user !== null,
    isAdmin: user?.role === "ADMIN",
    canSell: user?.role === "ADMIN" || user?.role === "SELLER",
  };
}

function useSessionMutation<TVariables>(request: (variables: TVariables) => Promise<SessionResponse>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: request,
    onSuccess: (data) => {
      // Everything cached belonged to the previous visitor: start clean, then seed the session.
      queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== "session" });
      queryClient.setQueryData(queryKeys.session, data);
    },
  });
}

export function useLogin() {
  return useSessionMutation((body: LoginRequest) =>
    sessionRequest("/api/session/login", { method: "POST", body: JSON.stringify(body) }),
  );
}

export function useRegister() {
  return useSessionMutation((body: RegisterRequest) =>
    sessionRequest("/api/session/register", { method: "POST", body: JSON.stringify(body) }),
  );
}

export function useLogout() {
  return useSessionMutation(() => sessionRequest("/api/session", { method: "DELETE" }));
}
