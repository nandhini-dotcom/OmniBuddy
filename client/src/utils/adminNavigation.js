import {
  Activity,
  Cpu,
  Flag,
  HeartPulse,
  LayoutDashboard,
  Plug,
  ToggleRight,
  UserRound,
  Users,
} from "lucide-react";

export const adminNavItems = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/users", label: "Users", icon: Users },
  { to: "/admin/usage", label: "Usage", icon: Activity },
  { to: "/admin/platforms", label: "Platforms", icon: Plug },
  { to: "/admin/ai", label: "AI configuration", icon: Cpu },
  { to: "/admin/features", label: "Features", icon: ToggleRight },
  { to: "/admin/reports", label: "Reports", icon: Flag },
  { to: "/admin/health", label: "System health", icon: HeartPulse },
  { to: "/admin/profile", label: "My profile", icon: UserRound },
];