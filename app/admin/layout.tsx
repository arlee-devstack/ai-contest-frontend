import AdminShell from "@/components/admin/AdminShell";
import { RoleGuard } from "@/components/auth/RouteGuards";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allowedRoles={["ADMIN"]}>
      <AdminShell>{children}</AdminShell>
    </RoleGuard>
  );
}
