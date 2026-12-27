import { redirect } from "next/navigation";
import { getCurrentSession, isGoogleOAuthConfigured } from "@/lib/auth";
import { AdminLoginClient } from "@/components/AdminLoginClient";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await getCurrentSession();
  if (session?.isAdmin) {
    redirect("/admin");
  }
  if (session && !session.isAdmin) {
    redirect("/");
  }

  const params = await searchParams;

  return (
    <AdminLoginClient
      googleConfigured={isGoogleOAuthConfigured()}
      isDev={process.env.NODE_ENV !== "production"}
      initialError={params.error}
    />
  );
}
