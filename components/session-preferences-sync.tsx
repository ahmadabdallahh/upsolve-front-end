"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { queryKeys } from "@/lib/api/query-keys";
import { applyPreferences } from "@/lib/preferences";
import { getSessionUser } from "@/features/auth/api";
import { usePreferencesQuery } from "@/features/account-settings/hooks";

/**
 * Apply the signed-in account's saved preferences (theme, language, density)
 * as soon as a session exists — including login with a `next` redirect and
 * after signup/verification — so the UI never falls back to dark defaults.
 */
export function SessionPreferencesSync() {
  const session = useQuery({
    queryKey: queryKeys.session,
    queryFn: ({ signal }) => getSessionUser(signal),
    retry: false,
    staleTime: 30_000,
  });
  const preferences = usePreferencesQuery(Boolean(session.data));

  useEffect(() => {
    if (preferences.data) applyPreferences(preferences.data.preferences);
  }, [preferences.data]);

  return null;
}
