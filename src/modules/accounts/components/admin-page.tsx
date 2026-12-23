import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { FridgeShell } from "@/modules/hub/fridge-shell";
import { appModules } from "@/modules/registry";
import { requireAdmin } from "@/shared/auth/server";
import { ios } from "@/shared/ui/ios";
import { listMembers } from "../data/users";
import { AdminMembers } from "./admin-members";

export async function AdminPage() {
  const scope = await requireAdmin();
  const members = await listMembers();
  const modules = appModules.map(({ id, name }) => ({ id, name }));

  return (
    <FridgeShell title="Administration" eyebrow="Réglages" disabledModules={scope.disabledModules}>
      <main className={ios.page}>
        <AdminMembers
          modules={modules}
          members={members.map((member) => ({
            id: member.id,
            name: member.name,
            login: member.login,
            role: member.role,
            active: member.active,
            enabledModules: modules.map((module) => module.id).filter((id) => !member.disabledModules.includes(id)),
            lastLoginLabel: member.lastLoginAt ? `Connecté·e ${formatDistanceToNow(member.lastLoginAt, { addSuffix: true, locale: fr })}` : "Jamais connecté·e",
            isMe: member.id === scope.userId,
          }))}
        />
      </main>
    </FridgeShell>
  );
}
