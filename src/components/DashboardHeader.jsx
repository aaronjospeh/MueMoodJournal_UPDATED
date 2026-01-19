import React, { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./DashboardHeader.css";
import mueLogo from "../assets/mue.svg";
import { useAuth } from "../context/Auth.jsx"; // ✅ ambil dari context

const DashboardHeader = ({ onMenuToggle, userName: userNameProp }) => {
  const navigate = useNavigate();
  const { user, authReady } = useAuth();

  const goProfile = () => navigate("/dashboard/profile");

  // ✅ prioritas: prop -> user dari context -> fallback
  const userName = useMemo(() => {
    if (userNameProp) return userNameProp;
    if (!authReady) return "...";
    return user?.username || "User";
  }, [userNameProp, user?.username, authReady]);

  return (
    <header className="dashboard-header">
      <div className="dashboard-header-left">
        <button
          type="button"
          className="hamburger-btn"
          onClick={onMenuToggle}
          aria-label="Toggle menu"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M3 12h18M3 6h18M3 18h18"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </button>

        <Link to="/dashboard" className="dashboard-logo">
          <img src={mueLogo} alt="Mue logo" className="logo-icon" />
          <span className="logo-name">Mue</span>
        </Link>
      </div>

      <div className="dashboard-header-right">
        <button
          type="button"
          className="user-profile-btn"
          onClick={goProfile}
          aria-label="Go to user profile"
        >
          <div className="user-profile">
            <span className="user-icon-btn" aria-hidden="true">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" />
                <circle cx="12" cy="10" r="3" fill="currentColor" />
                <path
                  d="M6.5 18.5c1-2 3-3.5 5.5-3.5s4.5 1.5 5.5 3.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </span>

            <span className="user-name">{userName}</span>
          </div>
        </button>
      </div>
    </header>
  );
};

export default DashboardHeader;
