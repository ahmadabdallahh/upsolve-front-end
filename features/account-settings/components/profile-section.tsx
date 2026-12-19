"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState, type ChangeEvent } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { TextField } from "@/components/ui/text-field";
import { useValidationMessage } from "@/components/use-validation-message";
import { usernameSchema } from "@/features/auth/schemas";
import { useSessionExpiredRedirect, useSessionQuery } from "@/features/auth/hooks";
import { roleLabelKey } from "@/features/rbac/helpers";
import type { User } from "@/lib/api/contracts";
import { ApiError } from "@/lib/api/client";
import { errorMessage } from "@/lib/utils";
import { avatarSrc, buildProfileUpdate, profileFormFromUser } from "../helpers";
import {
  useRemoveAvatarMutation,
  useUpdateProfileMutation,
  useUploadAvatarMutation,
  useUsernameAvailabilityQuery,
} from "../hooks";
import { profileFormSchema, validateAvatarFileKey, type ProfileFormValues } from "../schemas";
import { FormSection, TextAreaField } from "./fields";

const LINK_KEYS: (keyof ProfileFormValues["links"])[] = ["website", "github", "linkedin", "twitter", "codeforces"];
const LINK_LABEL_KEYS: Record<keyof ProfileFormValues["links"], "linkWebsite" | "linkGithub" | "linkLinkedin" | "linkTwitter" | "linkCodeforces"> = {
  website: "linkWebsite",
  github: "linkGithub",
  linkedin: "linkLinkedin",
  twitter: "linkTwitter",
  codeforces: "linkCodeforces",
};

export function ProfileSection() {
  const t = useTranslations("Settings.profile");
  const { data: user, isError, error } = useSessionQuery();
  const sessionExpired = useSessionExpiredRedirect(isError ? error : null);
  if (!user || (isError && sessionExpired)) return <PageSkeleton label={t("loading")} />;
  return <ProfileForm user={user} />;
}

function ProfileForm({ user }: { user: User }) {
  const t = useTranslations("Settings.profile");
  const tRbac = useTranslations("Rbac");
  const tRole = tRbac(roleLabelKey(user.role));
  const translate = useValidationMessage();
  const [form, setForm] = useState<ProfileFormValues>(() => profileFormFromUser(user));
  const [error, setError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<unknown>(null);
  useSessionExpiredRedirect(authError);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [debouncedUsername, setDebouncedUsername] = useState(form.username);
  const update = useUpdateProfileMutation();
  const upload = useUploadAvatarMutation();
  const remove = useRemoveAvatarMutation();
  const availability = useUsernameAvailabilityQuery(debouncedUsername);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedUsername(form.username), 350);
    return () => window.clearTimeout(timer);
  }, [form.username]);

  const refetchAvailability = availability.refetch;
  const canCheck = usernameSchema.safeParse(debouncedUsername).success && debouncedUsername !== user.username;
  useEffect(() => {
    if (canCheck) void refetchAvailability();
  }, [canCheck, debouncedUsername, refetchAvailability]);

  function setField<K extends keyof ProfileFormValues>(key: K, value: ProfileFormValues[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function setLink(key: keyof ProfileFormValues["links"], value: string) {
    setForm((current) => ({ ...current, links: { ...current.links, [key]: value } }));
  }

  async function handleSave() {
    setError(null);
    const parsed = profileFormSchema.safeParse(form);
    if (!parsed.success) {
      setError(translate(parsed.error.issues[0]?.message) ?? t("checkFields"));
      return;
    }
    const payload = buildProfileUpdate(parsed.data, user);
    if (Object.keys(payload).length === 0) {
      toast.info(t("noChanges"));
      return;
    }
    try {
      const result = await update.mutateAsync(payload);
      setForm(profileFormFromUser(result.user));
      toast.success(t("saved"));
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) setAuthError(cause);
      toast.error(errorMessage(cause, t("saveError")));
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    const problem = file ? validateAvatarFileKey(file) : null;
    if (problem) {
      toast.error(t(problem));
      setAvatarFile(null);
      event.target.value = "";
      return;
    }
    setAvatarFile(file);
  }

  async function handleUpload() {
    if (!avatarFile) return;
    try {
      await upload.mutateAsync(avatarFile);
      toast.success(t("avatarUpdated"));
      setAvatarFile(null);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) setAuthError(cause);
      toast.error(errorMessage(cause, t("uploadError")));
    }
  }

  async function handleRemove() {
    try {
      await remove.mutateAsync();
      toast.success(t("avatarRemoved"));
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) setAuthError(cause);
      toast.error(errorMessage(cause, t("removeError")));
    }
  }

  const src = avatarSrc(user.avatarUrl);
  const checking = canCheck && debouncedUsername === form.username && availability.isFetching;
  const status = canCheck && debouncedUsername === form.username && availability.data
    ? availability.data.available ? t("available") : t("taken")
    : null;

  return (
    <FormSection title={t("title")} description={t("description")} action={
      <Button pending={update.isPending} pendingLabel={t("saving")} onClick={() => void handleSave()}>{t("save")}</Button>
    }>
      <div className="flex flex-wrap items-center gap-4 border-b border-[var(--line)] pb-5">
        {src ? (
          <Image src={src} alt={t("avatarAlt")} width={64} height={64} unoptimized className="size-16 border border-[var(--line-2)] object-cover" />
        ) : (
          <div className="grid size-16 place-items-center border border-dashed border-[var(--line-2)] font-mono text-[10px] text-[var(--muted)]">{t("noImage")}</div>
        )}
        <div className="grid min-w-0 gap-2">
          <p className="grid gap-1">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">{t("role")}</span>
            <span className="w-fit border border-[var(--line-2)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--accent)]">
              {tRole}
            </span>
          </p>
          <input type="file" accept="image/jpeg,image/png,image/webp" aria-label={t("avatarImageAria")} onChange={handleFileChange} className="w-full min-w-0 max-w-xs text-xs text-[var(--text-2)] file:me-3 file:border file:border-[var(--line-2)] file:bg-[var(--surface-2)] file:px-3 file:py-2 file:font-mono file:text-[10px] file:uppercase" />
          <div className="flex flex-wrap gap-3">
            <Button compact disabled={!avatarFile} pending={upload.isPending} pendingLabel={t("uploading")} onClick={() => void handleUpload()}>{t("uploadAvatar")}</Button>
            {src ? <Button compact variant="secondary" pending={remove.isPending} pendingLabel={t("removing")} onClick={() => void handleRemove()}>{t("removeAvatar")}</Button> : null}
          </div>
          <p className="text-xs text-[var(--muted)]">{t("avatarHint")}</p>
        </div>
      </div>

      <div className="grid items-start gap-x-5 gap-y-5 sm:grid-cols-2">
        <div className="grid content-start gap-2">
          <TextField label={t("username")} value={form.username} dir="ltr" onChange={(event) => setField("username", event.target.value)} description={t("usernameDescription")} />
          {checking ? <p className="text-xs leading-5 text-[var(--muted)]" role="status">{t("checking")}</p> : null}
          {status ? <p className={`text-xs leading-5 ${availability.data?.available ? "text-[var(--ok)]" : "text-[var(--danger)]"}`} role="status">{status}</p> : null}
        </div>
        <TextField label={t("displayName")} value={form.displayName} maxLength={80} onChange={(event) => setField("displayName", event.target.value)} />
        <TextField label={t("codeforcesHandle")} value={form.codeforcesHandle} dir="ltr" onChange={(event) => setField("codeforcesHandle", event.target.value)} description={t("codeforcesHandleDescription")} />
        <TextAreaField label={t("bio")} value={form.bio} maxLength={500} onChange={(value) => setField("bio", value)} description={t("bioDescription")} />
      </div>

      <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
        <p className="eyebrow sm:col-span-2">{t("links")}</p>
        {LINK_KEYS.map((key) => (
          <TextField key={key} label={t(LINK_LABEL_KEYS[key])} type="url" dir="ltr" value={form.links[key]} maxLength={300} onChange={(event) => setLink(key, event.target.value)} placeholder="https://" />
        ))}
      </div>

      {error ? <p role="alert" className="text-xs leading-5 text-[var(--danger)]">{translate(error)}</p> : null}
    </FormSection>
  );
}
