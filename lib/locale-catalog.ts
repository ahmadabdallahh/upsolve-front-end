import type { Messages } from "@/components/i18n-provider";

export type Locale = "en" | "ar";

type Loader = () => Promise<{ default: Messages }>;

export const catalogLoaders: Record<Locale, Loader> = {
  en: () => import("@/messages/en.json"),
  ar: () => import("@/messages/ar.json"),
};

/**
 * Always return a complete catalog. A failed locale import must never leave a
 * scoped catalog in place, which would render raw translation keys.
 */
export async function loadLocaleCatalog(
  locale: Locale,
  loaders: Record<Locale, Loader> = catalogLoaders,
): Promise<Messages> {
  try {
    return (await loaders[locale]()).default;
  } catch {
    return (await loaders.en()).default;
  }
}
