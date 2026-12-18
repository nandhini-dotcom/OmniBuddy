import { Link, useLocation } from "react-router-dom";
import { Menu, ShieldCheck } from "lucide-react";import ThemeToggle from "../common/ThemeToggle.jsx";
import useAuth from "../../hooks/useAuth.js";
import { flatNavItems } from "../../utils/navigation.js";
import { getFirstName, getInitials } from "../../utils/user.js";

export default function DashboardTopbar({ onMenuClick }) {
  const { pathname } = useLocation();
  const { user } = useAuth();

  // Longest matching menu item wins, so /dashboard/history/abc shows "Chat History"
  const current = flatNavItems
    .filter((item) => !item.end && (pathname === item.to || pathname.startsWith(`${item.to}/`)))
    .sort((a, b) => b.to.length - a.to.length)[0];
  const title = current ? current.label : "Dashboard";

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-page/80 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open sidebar menu"
          className="grid h-10 w-10 place-items-center rounded-xl border border-line bg-surface text-ink-soft transition hover:bg-surface-2 hover:text-ink lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="text-lg font-semibold text-ink">{title}</h1>
      </div>

      <div className="flex items-center gap-3">
                {user?.role === "admin" && (
          <Link to="/admin" className="btn btn-outline" aria-label="Open the admin area">
            <ShieldCheck className="h-4 w-4" />
            <span className="hidden sm:inline">Admin</span>
          </Link>
        )}
        <ThemeToggle />
        {user && (
          <div className="flex items-center gap-2.5">
            <span className="hidden text-sm font-medium text-ink sm:block">
              {getFirstName(user.name)}
            </span>
            <span
              title={user.email}
              className="grid h-10 w-10 place-items-center rounded-full bg-linear-to-br from-indigo-500 to-fuchsia-500 text-sm font-bold text-white"
            >
              {getInitials(user.name)}
            </span>
          </div>
        )}
      </div>
    </header>
  );
}