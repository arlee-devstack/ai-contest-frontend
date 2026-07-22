"use client";

import { useEffect } from "react";
import { Alert, Spin } from "antd";
import { usePathname, useRouter } from "next/navigation";
import { useMaintenance } from "@/lib/queries/useMaintenance";
import { useAuth } from "@/lib/useAuth";

const RETURN_TO_KEY = "maintenance_return_to";

export default function MaintenanceGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data, isLoading: maintenanceLoading } = useMaintenance();
  const { role, isLoading: authLoading } = useAuth();
  const isMaintenancePage = pathname === "/maintenance";
  const isAdmin = role === "ADMIN";
  const shouldBlock = data?.active === true && !isAdmin;

  useEffect(() => {
    if (maintenanceLoading || authLoading) return;
    if (shouldBlock && !isMaintenancePage) {
      const current = `${window.location.pathname}${window.location.search}`;
      sessionStorage.setItem(RETURN_TO_KEY, current);
      router.replace("/maintenance");
      return;
    }
    if (isMaintenancePage && data && !data.active) {
      const returnTo = sessionStorage.getItem(RETURN_TO_KEY) || "/";
      sessionStorage.removeItem(RETURN_TO_KEY);
      router.replace(returnTo === "/maintenance" ? "/" : returnTo);
    }
  }, [authLoading, data, isMaintenancePage, maintenanceLoading, router, shouldBlock]);

  if (shouldBlock && !isMaintenancePage) {
    return <div style={{ minHeight: "100vh", display: "grid", placeItems: "center" }}><Spin size="large" /></div>;
  }

  return (
    <>
      {data?.active && isAdmin ? (
        <Alert banner showIcon type="warning" message="현재 점검 모드가 활성화되어 있습니다. 관리자는 서비스를 계속 이용할 수 있습니다." />
      ) : null}
      {children}
    </>
  );
}
