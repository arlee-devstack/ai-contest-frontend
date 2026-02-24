import type { MenuProps } from "antd";
import type { Role } from "@/types/auth";

export type NavItem = {
  key: string;
  label: string;
  href: string;
  allow: Role[];
};

export const NAV_ITEMS: NavItem[] = [
  { key: "/contests", label: "경진대회", href: "/contests", allow: ["GUEST","USER","PARTICIPANT","FINALIST","ADMIN"] },
  { key: "/notices", label: "공지사항", href: "/notices", allow: ["GUEST","USER","PARTICIPANT","FINALIST","ADMIN"] },
  { key: "/submission", label: "제출", href: "/submission", allow: ["PARTICIPANT","FINALIST","ADMIN"] },
  { key: "/admin", label: "관리", href: "/admin", allow: ["ADMIN"] },
];

export function buildMenuItems(
  role: Role,
  LinkComp: (href: string, label: string) => React.ReactNode
): MenuProps["items"] {
  return NAV_ITEMS
    .filter((it) => it.allow.includes(role))
    .map((it) => ({
      key: it.key,
      label: LinkComp(it.href, it.label),
    }));
}

export function getSelectedKey(pathname: string, visibleKeys: string[]) {
  const sorted = [...visibleKeys].sort((a, b) => b.length - a.length);
  return sorted.find((k) => pathname === k || pathname.startsWith(k + "/")) ?? "";
}