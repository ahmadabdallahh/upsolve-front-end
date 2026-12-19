"use client";

import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState, type ChangeEvent } from "react";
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

const LINK_KEYS: (keyof ProfileFormValues["links"])[] = [
  "website",
  "github",
  "linkedin",
  "twitter",
  "codeforces",
];
const LINK_LABEL_KEYS: Record<
  keyof ProfileFormValues["links"],
  "linkWebsite" | "linkGithub" | "linkLinkedin" | "linkTwitter" | "linkCodeforces"
> = {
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
  if (!user || (isError && sessionExpired)) return <PageSkeleton label={t("loading")} embedded />;
  return <ProfileForm user={user} />;
}

function ProfileForm({ user }: { user: User }) {
  const t = useTranslations("Settings.profile");
  const tRbac = useTranslations("Rbac");
  const tRole = tRbac(roleLabelKey(user.role));
  const translate = useValidationMessage();
  const [form, setForm] = useState<ProfileFormValues>(() => profileFormFromUser(user));
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<unknown>(null);
  useSessionExpiredRedirect(authError);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [confirmRemoveAvatar, setConfirmRemoveAvatar] = useState(false);
  const [debouncedUsername, setDebouncedUsername] = useState(form.username);
  const update = useUpdateProfileMutation();
  const upload = useUploadAvatarMutation();
  const remove = useRemoveAvatarMutation();
  const availability = useUsernameAvailabilityQuery(debouncedUsername);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedUsername(form.username), 350);
    return () => window.clearTimeout(timer);
  }, [form.username]);

  const avatarPreview = useMemo(
    () =>
      avatarFile && typeof URL.createObjectURL === "function"
        ? URL.createObjectURL(avatarFile)
        : null,
    [avatarFile],
  );

  useEffect(() => {
    if (!avatarPreview) return;
    return () => URL.revokeObjectURL(avatarPreview);
  }, [avatarPreview]);

  const refetchAvailability = availability.refetch;
  const canCheck =
    usernameSchema.safeParse(debouncedUsername).success && debouncedUsername !== user.username;
  useEffect(() => {
    if (canCheck) void refetchAvailability();
  }, [canCheck, debouncedUsername, refetchAvailability]);

  function setField<K extends keyof ProfileFormValues>(key: K, value: ProfileFormValues[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => ({ ...current, [key]: "" }));
  }

  function setLink(key: keyof ProfileFormValues["links"], value: string) {
    setForm((current) => ({ ...current, links: { ...current.links, [key]: value } }));
  }

  async function handleSave() {
    setError(null);
    const parsed = profileFormSchema.safeParse(form);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!errors[key]) errors[key] = translate(issue.message) ?? issue.message;
      }
      setFieldErrors(errors);
      setError(translate(parsed.error.issues[0]?.message) ?? t("checkFields"));
      const first = Object.keys(errors)[0];
      if (first) document.getElementById(`profile-${first}`)?.focus();
      return;
    }
    setFieldErrors({});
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
      setConfirmRemoveAvatar(false);
      toast.success(t("avatarRemoved"));
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) setAuthError(cause);
      toast.error(errorMessage(cause, t("removeError")));
    }
  }

  const src = avatarPreview ?? avatarSrc(user.avatarUrl);
  const checking = canCheck && debouncedUsername === form.username && availability.isFetching;
  const status =
    canCheck && debouncedUsername === form.username && availability.data
      ? availability.data.available
        ? t("available")
        : t("taken")
      : null;
  const saveButton = (
    <Button pending={update.isPending} pendingLabel={t("saving")} onClick={() => void handleSave()}>
      {t("save")}
    </Button>
  );

  return (
    <FormSection title={t("title")} description={t("description")} action={saveButton}>
      <div className="flex flex-wrap items-center gap-4 border-b border-[var(--line)] pb-5">
        {src ? (
          <Image
            src={src}
            alt={t("avatarAlt")}
            width={64}
            height={64}
            unoptimized
            className="size-16 border border-[var(--line-2)] object-cover"
          />
        ) : (
          <div className="grid size-16 place-items-center border border-dashed border-[var(--line-2)] font-mono text-label text-[var(--muted)]">
            {t("noImage")}
          </div>
        )}
        <div className="grid min-w-0 gap-2">
          <p className="grid gap-1">
            <span className="font-mono text-label uppercase tracking-[0.12em] text-[var(--muted)]">
              {t("role")}
            </span>
            <span className="w-fit border border-[var(--line-2)] px-2 py-0.5 font-mono text-label uppercase tracking-label text-[var(--accent)]">
              {tRole}
            </span>
          </p>
          <label className="inline-flex min-h-control cursor-pointer items-center gap-2 border border-[var(--line-2)] bg-[var(--surface-2)] px-3 font-mono text-label font-semibold uppercase tracking-label text-[var(--text)] hover:border-[var(--accent)]">
            <span>{t("chooseAvatar")}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-label={t("avatarImageAria")}
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>
          {avatarFile ? <p className="text-xs text-[var(--muted)]">{avatarFile.name}</p> : null}
          <div className="flex flex-wrap gap-3">
            <Button
              compact
              disabled={!avatarFile}
              pending={upload.isPending}
              pendingLabel={t("uploading")}
              onClick={() => void handleUpload()}
            >
              {t("uploadAvatar")}
            </Button>
            {src && !confirmRemoveAvatar ? (
              <Button compact variant="secondary" onClick={() => setConfirmRemoveAvatar(true)}>
                {t("removeAvatar")}
              </Button>
            ) : null}
            {confirmRemoveAvatar ? (
              <>
                <Button
                  compact
                  variant="danger"
                  pending={remove.isPending}
                  pendingLabel={t("removing")}
                  onClick={() => void handleRemove()}
                >
                  {t("confirmRemoveAvatar")}
                </Button>
                <Button compact variant="ghost" onClick={() => setConfirmRemoveAvatar(false)}>
                  {t("cancel")}
                </Button>
              </>
            ) : null}
          </div>
          <p className="text-xs text-[var(--muted)]">{t("avatarHint")}</p>
        </div>
      </div>

      <div className="grid items-start gap-x-5 gap-y-5 sm:grid-cols-2">
        <div className="grid content-start gap-2">
          <TextField
            id="profile-username"
            label={t("username")}
            value={form.username}
            dir="ltr"
            required
            aria-describedby={status || checking ? "profile-username-status" : undefined}
            onChange={(event) => setField("username", event.target.value)}
            description={t("usernameDescription")}
            error={fieldErrors.username}
          />
          {checking ? (
            <p
              id="profile-username-status"
              className="text-xs leading-5 text-[var(--muted)]"
              role="status"
            >
              {t("checking")}
            </p>
          ) : null}
          {status ? (
            <p
              id="profile-username-status"
              className={`text-xs leading-5 ${availability.data?.available ? "text-[var(--ok)]" : "text-[var(--danger)]"}`}
              role="status"
            >
              {status}
            </p>
          ) : null}
        </div>
        <div className="grid gap-1">
          <TextField
            id="profile-displayName"
            label={t("displayName")}
            value={form.displayName}
            maxLength={80}
            onChange={(event) => setField("displayName", event.target.value)}
            error={fieldErrors.displayName}
          />
          <p className="text-end font-mono text-label text-[var(--muted)]">
            {form.displayName.length}/80
          </p>
        </div>
        <TextField
          id="profile-codeforcesHandle"
          label={t("codeforcesHandle")}
          value={form.codeforcesHandle}
          dir="ltr"
          onChange={(event) => setField("codeforcesHandle", event.target.value)}
          description={t("codeforcesHandleDescription")}
          error={fieldErrors.codeforcesHandle}
        />
        <TextAreaField
          id="profile-bio"
          label={t("bio")}
          value={form.bio}
          maxLength={500}
          onChange={(value) => setField("bio", value)}
          description={t("bioDescription")}
          error={fieldErrors.bio}
        />
      </div>

      <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
        <p className="eyebrow sm:col-span-2">{t("links")}</p>
        {LINK_KEYS.map((key) => (
          <TextField
            key={key}
            label={t(LINK_LABEL_KEYS[key])}
            type="url"
            dir="ltr"
            value={form.links[key]}
            maxLength={300}
            onChange={(event) => setLink(key, event.target.value)}
            placeholder="https://"
          />
        ))}
      </div>

      {error ? (
        <p role="alert" className="text-xs leading-5 text-[var(--danger)]">
          {translate(error)}
        </p>
      ) : null}
      <div className="flex justify-end border-t border-[var(--line)] pt-4">{saveButton}</div>
    </FormSection>
  );
}
