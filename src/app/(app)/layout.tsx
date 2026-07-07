import { redirect } from "next/navigation";
import { getCurrentUserAndProfile } from "@/lib/auth";
import { Sidebar } from "@/components/sidebar";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, profile } = await getCurrentUserAndProfile();

  if (!user) {
    redirect("/login");
  }

  const role = profile?.role ?? "lecture_seule";
  const fullName = profile?.full_name ?? user.email ?? "Utilisateur";

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <Sidebar role={role} fullName={fullName} />
      <main className="flex-1 overflow-x-hidden bg-tpf-gray-light p-4 dark:bg-slate-900 lg:p-8">
        {children}
      </main>
    </div>
  );
}
