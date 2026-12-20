import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { loadLocaleCatalog } from "@/lib/locale-catalog";

export async function resolveLocale(): Promise<"en" | "ar"> {
  const cookieLocale = (await cookies()).get("language")?.value;
  if (cookieLocale === "ar" || cookieLocale === "en") return cookieLocale;
  const accept = (await headers()).get("accept-language")?.toLowerCase() ?? "";
  return accept.startsWith("ar") || /(^|,)\s*ar\b/.test(accept) ? "ar" : "en";
}

export default getRequestConfig(async () => {
  const locale = await resolveLocale();

  return {
    locale,
    messages: await loadLocaleCatalog(locale),
  };
});
