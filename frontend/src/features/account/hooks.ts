"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, unwrap } from "@/shared/api/client";
import { queryKeys } from "@/shared/api/query-keys";
import type { UpdateProfileRequest, UserProfile } from "@/shared/api/types";

export function useProfile() {
  return useQuery({
    queryKey: queryKeys.profile,
    queryFn: () => unwrap<UserProfile>(api.GET("/api/v1/users/me")),
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateProfileRequest) => unwrap<UserProfile>(api.PUT("/api/v1/users/me", { body })),
    onSuccess: (profile) => {
      queryClient.setQueryData(queryKeys.profile, profile);
      // The BFF refreshed the session cookie's name; reload it for the header.
      queryClient.invalidateQueries({ queryKey: queryKeys.session });
    },
  });
}
