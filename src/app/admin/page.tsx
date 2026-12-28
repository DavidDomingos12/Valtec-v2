import { redirect } from "next/navigation";
import { getCurrentSession, isGoogleOAuthConfigured } from "@/lib/auth";
import {
  getDatabaseProviderInfo,
  getDatabaseUsageInfo,
  readDatabase,
} from "@/lib/db";
import { getMediaUsageInfo, getStorageProviderInfo } from "@/lib/storage";
import { AdminDashboard } from "@/components/AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/admin/login");
  }
  if (!session.isAdmin) {
    redirect("/");
  }

  const db = await readDatabase();
  const [dbUsage, mediaUsage] = await Promise.all([
    getDatabaseUsageInfo(db),
    getMediaUsageInfo(),
  ]);

  return (
    <AdminDashboard
      initialData={db}
      adminEmail={session.email}
      infraStatus={{
        dbLabel: getDatabaseProviderInfo().label,
        dbOnline: getDatabaseProviderInfo().isPersistentOnline,
        storageLabel: getStorageProviderInfo().label,
        storageOnline: getStorageProviderInfo().isPersistentCloud,
        googleOAuthConfigured: isGoogleOAuthConfigured(),
        dbUsage,
        mediaUsage,
      }}
    />
  );
}
