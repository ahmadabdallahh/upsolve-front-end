"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { TextField } from "@/components/ui/text-field";
import { usernameSchema } from "@/features/auth/schemas";
import { useSessionQuery } from "@/features/auth/hooks";
import type { User } from "@/lib/api/contracts";
import { errorMessage } from "@/lib/utils";
import { avatarSrc, buildProfileUpdate, profileFormFromUser } from "../helpers";
import {
  useRemoveAvatarMutation,
  useUpdateProfileMutation,
  useUploadAvatarMutation,
  useUsernameAvailabilityQuery,
} from "../hooks";
import { profileFormSchema, validateAvatarFile, type ProfileFormValues } from "../schemas";
import { FormSection, TextAreaField } from "./fields";

const LINK_KEYS: (keyof ProfileFormValues["links"])[] = ["website", "github", "linkedin", "twitter", "codeforces"];

export function ProfileSection() {
  const { data: user } = useSessionQuery();
  if (!user) return <PageSkeleton label="Loading profile" />;
  return <ProfileForm user={user} />;
}

function ProfileForm({ user }: { user: User }) {
  const [form, setForm] = useState<ProfileFormValues>(() => profileFormFromUser(user));
  const [error, setError] = useState<string | null>(null);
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
      setError(parsed.error.issues[0]?.message ?? "Check your profile fields.");
      return;
    }
    const payload = buildProfileUpdate(parsed.data, user);
    if (Object.keys(payload).length === 0) {
      toast.info("No profile changes to save.");
      return;
    }
    try {
      const result = await update.mutateAsync(payload);
      setForm(profileFormFromUser(result.user));
      toast.success("Profile saved.");
    } catch (cause) {
      toast.error(errorMessage(cause, "Could not save your profile."));
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    const problem = file ? validateAvatarFile(file) : null;
    if (problem) {
      toast.error(problem);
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
      toast.success("Avatar updated.");
      setAvatarFile(null);
    } catch (cause) {
      toast.error(errorMessage(cause, "Could not upload that image."));
    }
  }

  async function handleRemove() {
    try {
      await remove.mutateAsync();
      toast.success("Avatar removed.");
    } catch (cause) {
      toast.error(errorMessage(cause, "Could not remove your avatar."));
    }
  }

  const src = avatarSrc(user.avatarUrl);
  const checking = canCheck && debouncedUsername === form.username && availability.isFetching;
  const status = canCheck && debouncedUsername === form.username && availability.data
    ? availability.data.available ? "Username available" : "Username already taken"
    : null;

  return (
    <FormSection title="Profile" description="Your public identity on Upsolve." action={
      <Button pending={update.isPending} pendingLabel="Saving" onClick={() => void handleSave()}>Save profile</Button>
    }>
      <div className="flex flex-wrap items-center gap-4 border-b border-[var(--line)] pb-5">
        {src ? (
          <Image src={src} alt="Your avatar" width={64} height={64} unoptimized className="size-16 border border-[var(--line-2)] object-cover" />
        ) : (
          <div className="grid size-16 place-items-center border border-dashed border-[var(--line-2)] font-mono text-[10px] text-[var(--muted)]">NO IMAGE</div>
        )}
        <div className="grid min-w-0 gap-2">
          <input type="file" accept="image/jpeg,image/png,image/webp" aria-label="Avatar image" onChange={handleFileChange} className="w-full min-w-0 max-w-xs text-xs text-[var(--text-2)] file:mr-3 file:border file:border-[var(--line-2)] file:bg-[var(--surface-2)] file:px-3 file:py-2 file:font-mono file:text-[10px] file:uppercase" />
          <div className="flex flex-wrap gap-3">
            <Button compact disabled={!avatarFile} pending={upload.isPending} pendingLabel="Uploading" onClick={() => void handleUpload()}>Upload avatar</Button>
            {src ? <Button compact variant="secondary" pending={remove.isPending} pendingLabel="Removing" onClick={() => void handleRemove()}>Remove avatar</Button> : null}
          </div>
          <p className="text-xs text-[var(--muted)]">JPEG, PNG, or WebP. Max 2 MB.</p>
        </div>
      </div>

      <div className="grid items-start gap-x-5 gap-y-5 sm:grid-cols-2">
        <div className="grid content-start gap-2">
          <TextField label="Username" value={form.username} onChange={(event) => setField("username", event.target.value)} description="3–32 letters, digits, or underscores." />
          {checking ? <p className="text-xs leading-5 text-[var(--muted)]" role="status">Checking availability…</p> : null}
          {status ? <p className={`text-xs leading-5 ${availability.data?.available ? "text-[var(--ok)]" : "text-[var(--danger)]"}`} role="status">{status}</p> : null}
        </div>
        <TextField label="Display name" value={form.displayName} maxLength={80} onChange={(event) => setField("displayName", event.target.value)} />
        <TextField label="Codeforces handle" value={form.codeforcesHandle} onChange={(event) => setField("codeforcesHandle", event.target.value)} description="Used as your default handle for new analyses." />
        <TextAreaField label="Bio" value={form.bio} maxLength={500} onChange={(value) => setField("bio", value)} description="Up to 500 characters." />
      </div>

      <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
        <p className="eyebrow sm:col-span-2">Links</p>
        {LINK_KEYS.map((key) => (
          <TextField key={key} label={key} type="url" value={form.links[key]} onChange={(event) => setLink(key, event.target.value)} placeholder="https://" />
        ))}
      </div>

      {error ? <p role="alert" className="text-xs leading-5 text-[var(--danger)]">{error}</p> : null}
    </FormSection>
  );
}
