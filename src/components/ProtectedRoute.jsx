import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/Auth.jsx";

const ProtectedRoute = ({ roles, redirectTo }) => {
  const { authReady, isAuthenticated, user } = useAuth();
  const location = useLocation();

  // tunggu init auth selesai
  if (!authReady) return null; // atau spinner kecil

  // belum login
  if (!isAuthenticated) {
    // kalau route admin, arahkan ke /admin, selain itu ke /login
    const isAdminPath = location.pathname.startsWith("/admin");
    return (
      <Navigate
        to={isAdminPath ? "/admin" : "/login"}
        replace
        state={{ from: location }}
      />
    );
  }

  // kalau roles diset, cek role user
  if (Array.isArray(roles) && roles.length > 0) {
    const role = String(user?.role || "").toLowerCase();
    const allowed = roles.map((r) => String(r).toLowerCase()).includes(role);

    if (!allowed) {
      // kalau redirectTo dikasih, pakai itu
      if (redirectTo) return <Navigate to={redirectTo} replace />;

      // default redirect berdasarkan role
      if (role === "admin") return <Navigate to="/admin/dashboard" replace />;
      return <Navigate to="/dashboard" replace />;
    }
  }

  return <Outlet />;
};

export default ProtectedRoute;
