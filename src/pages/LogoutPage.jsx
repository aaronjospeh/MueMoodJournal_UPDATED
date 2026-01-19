import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { setAccessToken, clearRefreshCookie } from "../api/http";
import { useAuth } from "../context/Auth.jsx";

const LogoutPage = () => {
  const navigate = useNavigate();
  const { logout } = useAuth(); // kalau ada, aman. kalau belum ada, bikin (lihat catatan di bawah)

  useEffect(() => {
    // 1) clear token storage
    setAccessToken(null);
    clearRefreshCookie();

    // 2) reset auth state (optional tapi bagus)
    if (typeof logout === "function") logout();

    // 3) redirect
    navigate("/login", { replace: true });
  }, [navigate, logout]);

  return null; // gak perlu UI
};

export default LogoutPage;
