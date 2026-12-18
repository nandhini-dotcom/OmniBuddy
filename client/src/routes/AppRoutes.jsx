import { Routes, Route, Navigate, useParams } from "react-router-dom";
import PublicLayout from "../layouts/PublicLayout.jsx";
import AuthLayout from "../layouts/AuthLayout.jsx";
import DashboardLayout from "../layouts/DashboardLayout.jsx";
import AdminLayout from "../layouts/AdminLayout.jsx";
import ProtectedRoute from "./ProtectedRoute.jsx";
import GuestRoute from "./GuestRoute.jsx";
import Landing from "../pages/public/Landing.jsx";
import ComingSoon from "../pages/public/ComingSoon.jsx";
import NotFound from "../pages/public/NotFound.jsx";
import SystemCheck from "../pages/public/SystemCheck.jsx";
import Login from "../pages/auth/Login.jsx";
import Register from "../pages/auth/Register.jsx";
import ForgotPassword from "../pages/auth/ForgotPassword.jsx";
import ResetPassword from "../pages/auth/ResetPassword.jsx";
import DashboardHome from "../pages/user/DashboardHome.jsx";
import Chat from "../pages/user/Chat.jsx";
import Profile from "../pages/user/Profile.jsx";
import Settings from "../pages/user/Settings.jsx";
import ChatHistory from "../pages/user/ChatHistory.jsx";
import Translate from "../pages/user/Translate.jsx";
import Reminders from "../pages/user/Reminders.jsx";
import Memories from "../pages/user/Memories.jsx";
import Documents from "../pages/user/Documents.jsx";
import Images from "../pages/user/Images.jsx";
import Platforms from "../pages/user/Platforms.jsx";
import Help from "../pages/user/Help.jsx";
import AdminOverview from "../pages/admin/AdminOverview.jsx";
import AdminUsers from "../pages/admin/AdminUsers.jsx";
import AdminUsage from "../pages/admin/AdminUsage.jsx";
import AdminPlatforms from "../pages/admin/AdminPlatforms.jsx";
import AdminAI from "../pages/admin/AdminAI.jsx";
import AdminFeatures from "../pages/admin/AdminFeatures.jsx";
import AdminReports from "../pages/admin/AdminReports.jsx";
import AdminHealth from "../pages/admin/AdminHealth.jsx";
import AdminProfile from "../pages/admin/AdminProfile.jsx";
import { flatNavItems } from "../utils/navigation.js";

// Public pages that are not built yet. Each shows a clear "planned" notice.
const publicPlaceholders = [
  {
    path: "about",
    title: "About OmniBuddy",
    description: "Our story and mission page is on the way.",
    phase: "A later phase",
  },
  {
    path: "features",
    title: "Features",
    description: "A detailed tour of every OmniBuddy feature is on the way.",
    phase: "A later phase",
  },
  {
    path: "pricing",
    title: "Pricing",
    description: "Plans will be displayed here. Real payments are not planned initially.",
    phase: "A later phase",
  },
];

// Dashboard pages that are built. Anything else in the menu is still a placeholder.
const builtDashboardPaths = [
  "/dashboard",
  "/dashboard/chat",
  "/dashboard/history",
  "/dashboard/documents",
  "/dashboard/images",
  "/dashboard/translate",
  "/dashboard/reminders",
  "/dashboard/memories",
  "/dashboard/platforms",
  "/dashboard/profile",
  "/dashboard/settings",
  "/dashboard/help",
];

const dashboardPlaceholders = flatNavItems.filter(
  (item) => !builtDashboardPaths.includes(item.to)
);

// Old Phase 4 links (/dashboard/history/<id>) now open the chat page.
function HistoryRedirect() {
  const { id } = useParams();
  return <Navigate to={`/dashboard/chat/${id}`} replace />;
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public website: navbar + footer */}
      <Route element={<PublicLayout />}>
        <Route index element={<Landing />} />
        {publicPlaceholders.map((page) => (
          <Route
            key={page.path}
            path={page.path}
            element={
              <ComingSoon
                title={page.title}
                description={page.description}
                phase={page.phase}
              />
            }
          />
        ))}
        <Route path="*" element={<NotFound />} />
      </Route>

      {/* Login and register pages */}
      <Route element={<AuthLayout />}>
        {/* Logged-in users are sent to the dashboard instead */}
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>

        {/* Always reachable, even when logged in */}
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
      </Route>

      {/* User dashboard: only for logged-in users */}
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<DashboardHome />} />
          <Route path="chat/:id?" element={<Chat />} />
          <Route path="history" element={<ChatHistory />} />
          <Route path="history/:id" element={<HistoryRedirect />} />
          <Route path="documents" element={<Documents />} />
          <Route path="images" element={<Images />} />
          <Route path="translate" element={<Translate />} />
          <Route path="reminders" element={<Reminders />} />
          <Route path="memories" element={<Memories />} />
          <Route path="platforms" element={<Platforms />} />
          <Route path="profile" element={<Profile />} />
          <Route path="settings" element={<Settings />} />
          <Route path="help" element={<Help />} />

          {dashboardPlaceholders.map((item) => (
            <Route
              key={item.to}
              path={item.to.replace("/dashboard/", "")}
              element={
                <ComingSoon
                  title={item.label}
                  description={item.description}
                  phase={item.phase}
                  backTo="/dashboard"
                  backLabel="Back to dashboard"
                />
              }
            />
          ))}
        </Route>
      </Route>

      {/* Administrator area: logged in AND role "admin". The server checks this again on every request. */}
      <Route element={<ProtectedRoute roles={["admin"]} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminOverview />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="usage" element={<AdminUsage />} />
          <Route path="platforms" element={<AdminPlatforms />} />
          <Route path="ai" element={<AdminAI />} />
          <Route path="features" element={<AdminFeatures />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="health" element={<AdminHealth />} />
          <Route path="profile" element={<AdminProfile />} />
        </Route>
      </Route>

      {/* Phase 1 system check, kept for testing */}
      <Route path="/system-check" element={<SystemCheck />} />
    </Routes>
  );
}