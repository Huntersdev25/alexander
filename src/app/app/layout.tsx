import { getWorkspace } from "@/lib/auth";
import { Sidebar } from "@/components/app/sidebar";
import { Topbar } from "@/components/app/topbar";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { org, users, membership, isAdmin } = await getWorkspace();

  return (
    <div className="flex min-h-screen flex-1">
      <Sidebar isAdmin={isAdmin} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          orgName={org.nome}
          users={users.map((u) => ({ id: u.id, nome: u.nome, role: u.role }))}
          currentId={membership?.id ?? null}
        />
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
