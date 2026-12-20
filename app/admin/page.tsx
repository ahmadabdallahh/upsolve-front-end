import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AdminConsole } from "@/features/admin/components/admin-console";
import { AppHeader } from "@/features/auth/components/app-header";
import { RequireAuth } from "@/features/auth/components/require-auth";
import { RoleGate } from "@/features/rbac/components/role-gate";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Pages");
  return { title: t("adminTitle"), description: t("adminDescription"), robots: { index: false } };
}

export default function AdminPage() {
  return (
    <>
      <AppHeader />
      <RequireAuth>
        <RoleGate role="admin">
          <AdminConsole />
        </RoleGate>
      </RequireAuth>
    </>
  );
}
