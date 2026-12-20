import { apiUrl } from "@/lib/api/client";
import { formattingLocale } from "@/lib/utils";
import type { User } from "@/lib/api/contracts";
import type { ProfileUpdate } from "./api";
import type { ProfileFormValues } from "./schemas";

const LINK_KEYS: (keyof ProfileFormValues["links"])[] = [
  "website",
  "github",
  "linkedin",
  "twitter",
  "codeforces",
];

export function profileFormFromUser(user: User): ProfileFormValues {
  return {
    username: user.username,
    codeforcesHandle: user.codeforcesHandle ?? "",
    displayName: user.displayName ?? "",
    bio: user.bio ?? "",
    links: Object.fromEntries(
      LINK_KEYS.map((key) => [key, user.links?.[key] ?? ""]),
    ) as ProfileFormValues["links"],
  };
}

export function buildProfileUpdate(form: ProfileFormValues, user: User): ProfileUpdate {
  const payload: ProfileUpdate = {};
  if (form.username !== user.username) payload.username = form.username;
  const handle = form.codeforcesHandle.trim() || null;
  if (handle !== (user.codeforcesHandle ?? null)) payload.codeforcesHandle = handle;
  const displayName = form.displayName.trim() || null;
  if (displayName !== (user.displayName ?? null)) payload.displayName = displayName;
  const bio = form.bio.trim() || null;
  if (bio !== (user.bio ?? null)) payload.bio = bio;
  const links: Record<string, string | null> = {};
  for (const key of LINK_KEYS) {
    const next = form.links[key].trim() || null;
    if (next !== (user.links?.[key] ?? null)) links[key] = next;
  }
  if (Object.keys(links).length > 0) payload.links = links;
  return payload;
}

export function avatarSrc(avatarUrl?: string | null): string | null {
  if (!avatarUrl) return null;
  const prefix = "/api/v1";
  return avatarUrl.startsWith(prefix) ? apiUrl(avatarUrl.slice(prefix.length)) : avatarUrl;
}

export function safeExternalUrl(value?: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? value : null;
  } catch {
    return null;
  }
}

export function formatTimestamp(value: string | null, locale?: string): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(formattingLocale(locale));
}

export function describeDevice(userAgent?: string | null): string | null {
  if (!userAgent) return null;
  let browser: string | null = null;
  if (/Edg\//i.test(userAgent)) browser = "Edge";
  else if (/OPR\//i.test(userAgent)) browser = "Opera";
  else if (/Firefox\//i.test(userAgent)) browser = "Firefox";
  else if (/Chrome\//i.test(userAgent) || /CriOS\//i.test(userAgent)) browser = "Chrome";
  else if (/Safari\//i.test(userAgent)) browser = "Safari";
  else if (/curl\//i.test(userAgent)) browser = "curl";

  let os: string | null = null;
  if (/iPhone|iPad|iPod/i.test(userAgent)) os = "iOS";
  else if (/Android/i.test(userAgent)) os = "Android";
  else if (/Windows NT/i.test(userAgent)) os = "Windows";
  else if (/CrOS/i.test(userAgent)) os = "ChromeOS";
  else if (/Mac OS X|Macintosh/i.test(userAgent)) os = "macOS";
  else if (/Linux/i.test(userAgent)) os = "Linux";

  if (browser && os) return `${browser} on ${os}`;
  return browser ?? os;
}

export function maskIp(ip?: string | null): string | null {
  if (!ip) return null;
  const mappedIpv4 = ip.match(/(?:^|:)((?:\d{1,3}\.){3}\d{1,3})$/);
  if (mappedIpv4) ip = mappedIpv4[1];
  if (ip.includes(":")) {
    const groups = ip.split(":").filter(Boolean);
    return groups.length > 1 ? `${groups.slice(0, 2).join(":")}:…` : "IPv6";
  }
  const parts = ip.split(".");
  if (parts.length === 4) return `${parts[0]}.${parts[1]}.${parts[2]}.x`;
  return ip;
}
