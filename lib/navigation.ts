import {
  CalendarCheck,
  CreditCard,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Ticket,
  Users,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  icon: LucideIcon;
  href?: string; // no href = page is not built yet
};

export const navItems: NavItem[] = [
  { label: "Dashboard", icon: LayoutDashboard, href: "/" },
  { label: "Members", icon: Users, href: "/members" },
  { label: "Plans", icon: Ticket, href: "/plans" },
  { label: "Attendance", icon: CalendarCheck, href: "/attendance" },
  { label: "Payments", icon: CreditCard, href: "/payments" },
  { label: "Staff", icon: ShieldCheck, href: "/staff" },
  { label: "Gym profile", icon: Settings, href: "/gym-profile" },
];
