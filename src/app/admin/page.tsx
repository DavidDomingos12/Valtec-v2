import { redirect } from "next/navigation";
import { getCurrentSession, isGoogleOAuthConfigured } from "@/lib/auth";
import { getDatabaseProviderInfo, readDatabase } from "@/lib/db";
import { getStorageProviderInfo } from "@/lib/storage";
import { isGooglePlacesConfigured } from "@/lib/google-reviews";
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
        googlePlacesConfigured: isGooglePlacesConfigured(),
      }}
    />
  );
}
