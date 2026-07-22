import { useQuery } from "@tanstack/react-query";
import { getMaintenanceStatus } from "@/lib/api/maintenance.client";

export function useMaintenance() {
  return useQuery({
    queryKey: ["system", "maintenance"],
    queryFn: getMaintenanceStatus,
    staleTime: 10_000,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
    retry: false,
  });
}
