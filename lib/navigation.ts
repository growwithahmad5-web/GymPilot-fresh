import {
  CalendarCheck,
  BarChart3,
  CreditCard,
  WalletCards,
  LayoutDashboard,
  Settings,
  QrCode,
  ShieldCheck,
  Ticket,
  Users,
  ClipboardList,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  icon: LucideIcon;
  href?: string;
};

export const navItems: NavItem[] = [
  { label: "Dashboard", icon: LayoutDashboard, href: "/" },
  { label: "Members", icon: Users, href: "/members" },
  { label: "Plans", icon: Ticket, href: "/plans" },
  { label: "Memberships", icon: ClipboardList, href: "/memberships" },
  { label: "Attendance", icon: CalendarCheck, href: "/attendance" },
  { label: "Payments", icon: CreditCard, href: "/payments" },
  { label: "Staff", icon: ShieldCheck, href: "/staff" },
  { label: "Reports & Analytics", icon: BarChart3, href: "/reports" },
  { label: "QR Code", icon: QrCode, href: "/qr-code" },
  { label: "Gym profile", icon: Settings, href: "/gym-profile" },
  { label: "Subscription", icon: WalletCards, href: "/subscription" },
];
