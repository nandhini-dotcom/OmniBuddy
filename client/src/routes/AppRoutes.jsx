import { Suspense, lazy } from "react";
import { Routes, Route, Navigate, useParams } from "react-router-dom";
import PublicLayout from "../layouts/PublicLayout.jsx";
import AuthLayout from "../layouts/AuthLayout.jsx";
import DashboardLayout from "../layouts/DashboardLayout.jsx";
import AdminLayout from "../layouts/AdminLayout.jsx";
import FullPageLoader from "../components/common/FullPageLoader.jsx";
import ProtectedRoute from "./ProtectedRoute.jsx";
import GuestRoute from "./GuestRoute.jsx";
import Landing from "../pages/public/Landing.jsx";
import About from "../pages/public/About.jsx";
import Features from "../pages/public/Features.jsx";
import Pricing from "../pages/public/Pricing.jsx";
import NotFound from "../pages/public/NotFound.jsx";
import SystemCheck from "../pages/public/SystemCheck.jsx";
import Login from "../pages/auth/Login.jsx";
import Register from "../pages/auth/Register.jsx";
import ForgotPassword from "../pages/auth/ForgotPassword.jsx";
import ResetPassword from "../pages/auth/ResetPassword.jsx";
import DashboardHome from "../pages/user/DashboardHome.jsx";
import Profile from "../pages/user/Profile.jsx";
import Settings from "../pages/user/Settings.jsx";
import ChatHistory from "../pages/user/ChatHistory.jsx";
import Translate from "../pages/user/Translate.jsx";
import Reminders from "../pages/user/Reminders.jsx";
import Memories from "../pages/user/Memories.jsx";
import Platforms from "../pages/user/Platforms.jsx";
import Help from "../pages/user/Help.jsx";

// Loaded only when someone opens them (keeps the first download small)
const Chat = lazy(() => import("../pages/user/Chat.jsx"));
const Documents = lazy(() => import("../pages/user/Documents.jsx"));
const Images = lazy(() => import("../pages/user/Images.jsx"));
const AdminOverview = lazy(() => import("../pages/admin/AdminOverview.jsx"));
const AdminUsers = lazy(() => import("../pages/admin/AdminUsers.jsx"));
const AdminUsage = lazy(() => import("../pages/admin/AdminUsage.jsx"));
const AdminPlatforms = lazy(() => import("../pages/admin/AdminPlatforms.jsx"));
const AdminAI = lazy(() => import("../pages/admin/AdminAI.jsx"));
const AdminFeatures = lazy(() => import("../pages/admin/AdminFeatures.jsx"));
const AdminReports = lazy(() => import("../pages/admin/AdminReports.jsx"));
const AdminHealth = lazy(() => import("../pages/admin/AdminHealth.jsx"));
const AdminProfile = lazy(() => import("../pages/admin/AdminProfile.jsx"));

// Old Phase 4 links (/dashboard/history/<id>) now open the chat page.
function HistoryRedirect() {
  const { id } = useParams();
  return <Navigate to={`/dashboard/chat/${id}`} replace />;
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<FullPageLoader />}>
      <Routes>
        {/* Public website: navbar + footer */}
        <Route element={<PublicLayout />}>
          <Route index element={<Landing />} />
          <Route path="about" element={<About />} />
          <Route path="features" element={<Features />} />
          <Route path="pricing" element={<Pricing />} />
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
    </Suspense>
  );
}