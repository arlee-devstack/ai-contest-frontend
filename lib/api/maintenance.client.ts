import { apiFetchClient, apiGetClient } from "@/lib/api/apiFetch.client";

export type MaintenanceStatus = "NORMAL" | "SCHEDULED" | "MAINTENANCE";

export type MaintenancePublic = {
  status: MaintenanceStatus;
  active: boolean;
  title: string;
  message: string;
  starts_at: string | null;
  ends_at: string | null;
  server_time: string;
};

export type MaintenanceAdmin = MaintenancePublic & {
  enabled: boolean;
  updated_by: string | null;
  created_at: string | null;
  updated_at: string | null;
};

export type MaintenanceUpdate = {
  enabled: boolean;
  starts_at: string | null;
  ends_at: string | null;
  title: string;
  message: string;
};

export function getMaintenanceStatus() {
  return apiGetClient<MaintenancePublic>("/api/proxy/system/maintenance", {
    logoutOnUnauthorized: false,
  });
}

export function getAdminMaintenance() {
  return apiGetClient<MaintenanceAdmin>("/api/proxy/admin/maintenance");
}

export function updateAdminMaintenance(payload: MaintenanceUpdate) {
  return apiFetchClient<MaintenanceAdmin>("/api/proxy/admin/maintenance", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}
