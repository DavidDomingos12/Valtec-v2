import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { readDatabase } from "@/lib/db";
import { AdminDashboard } from "@/components/AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const db = await readDatabase();

  return <AdminDashboard initialData={db} adminEmail={session.email} />;
}
