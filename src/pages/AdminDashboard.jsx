import React, { useEffect, useMemo, useState } from "react";
import AdminSidebar from "../components/AdminSidebar.jsx";
import "./AdminDashboard.css";
import { http } from "../api/http";
import { useAuth } from "../context/Auth.jsx";

const mapTimeframe = (activeFilter) => {
  if (activeFilter === "weekly") return "week";
  if (activeFilter === "monthly") return "month";
  if (activeFilter === "yearly") return "year";
  return "year";
};

const formatBirthdate = (iso) => {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });
};

const formatJoinDate = (iso) => {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });
};

// last online simple: pakai current_login_at kalau ada, fallback last_login_at, fallback "-"
const formatLastOnline = (currentLogin, lastLogin) => {
  const iso = currentLogin || lastLogin;
  if (!iso) return "-";

  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";

  const now = new Date();
  const diffMs = now - d; // positif kalau sudah lewat
  const diffSec = Math.floor(diffMs / 1000);

  // kalau timestamp-nya di masa depan (clock mismatch)
  if (diffSec < 0) return "just now";

  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

  // detik
  if (diffSec < 60) return rtf.format(-diffSec, "second");

  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return rtf.format(-diffMin, "minute");

  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return rtf.format(-diffHour, "hour");

  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return rtf.format(-diffDay, "day");

  const diffWeek = Math.floor(diffDay / 7);
  if (diffWeek < 4) return rtf.format(-diffWeek, "week");

  const diffMonth = Math.floor(diffDay / 30);
  if (diffMonth < 12) return rtf.format(-diffMonth, "month");

  const diffYear = Math.floor(diffDay / 365);
  return rtf.format(-diffYear, "year");
};


const getAvatar = (fullName, username, email) => {
  const base = (fullName || username || email || "").trim();
  if (!base) return "U";
  const parts = base.split(" ").filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return base.slice(0, 2).toUpperCase();
};

const AdminDashboard = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  // periods state (buat Periods button)
  const [periodOpen, setPeriodOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState("yearly");

  // data state
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState("");

  // header admin name ambil dari auth (langsung ambil dari user)
  const { user } = useAuth();
  const adminName = user?.fullName || user?.username || user?.email || "Admin";
  const adminEmail = user?.email || "";

  const handleSelectPeriod = (p) => {
    setActiveFilter(p);
    setPeriodOpen(false);
    setCurrentPage(1);
  };

  const handleRefresh = () => {
    // jangan reload page (biar SPA), fetch ulang aja
    setCurrentPage(1);
    setSearchQuery("");
    fetchUsers(activeFilter);
  };

  const fetchUsers = async (filter) => {
    setLoading(true);
    setErrMsg("");

    try {
      const timeframe = mapTimeframe(filter);

      const res = await http.get("/user", {
        params: { timeframe }, // ✅ /api/v1/user?timeframe=year
        validateStatus: () => true,
      });

      if (res.status === 200 && res.data?.code === 200) {
        const list = Array.isArray(res.data?.data) ? res.data.data : [];

        // ✅ sanitize: buang password dari state
        const normalized = list.map((u) => ({
          id: u.user_id ?? u.id,
          name: u.fullName || u.username || "-",
          email: u.email || "-",
          birthdate: u.birthDate,
          gender: u.gender ? String(u.gender).charAt(0).toUpperCase() + String(u.gender).slice(1) : "-",
          joinDate: u.createdAt,
          lastOnline: { current: u.current_login_at, last: u.last_login_at },
          avatar: getAvatar(u.fullName, u.username, u.email),
        }));

        setUsers(normalized);
        return;
      }

      setUsers([]);
      setErrMsg(res.data?.errors?.message || `Failed to load users (HTTP ${res.status}).`);
    } catch (e) {
      setUsers([]);
      setErrMsg("Failed to load users. Check network / server.");
    } finally {
      setLoading(false);
    }
  };

  // fetch on mount & filter change
  useEffect(() => {
    fetchUsers(activeFilter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFilter]);

  // search client-side
  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return users;

    return users.filter((u) => {
      const a = String(u.name || "").toLowerCase();
      const b = String(u.email || "").toLowerCase();
      const c = String(u.gender || "").toLowerCase();
      return a.includes(q) || b.includes(q) || c.includes(q);
    });
  }, [users, searchQuery]);

  // pagination (client-side)
  const pageSize = 6; // bebas, tapi biar enak
  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedUsers = useMemo(() => {
    const start = (safeCurrentPage - 1) * pageSize;
    return filteredUsers.slice(start, start + pageSize);
  }, [filteredUsers, safeCurrentPage]);

  const goPrev = () => setCurrentPage((p) => Math.max(1, p - 1));
  const goNext = () => setCurrentPage((p) => Math.min(totalPages, p + 1));

  return (
    <div className="admin-dashboard-page">
      <AdminSidebar adminName={adminName} adminEmail={adminEmail} />

      <div className="admin-main-content">
        {/* Background Bubbles */}
        <div className="admin-bg-circles" aria-hidden="true">
          <div className="bubble bubble-1"></div>
          <div className="bubble bubble-2"></div>
          <div className="bubble bubble-3"></div>
          <div className="bubble bubble-4"></div>
          <div className="bubble bubble-5"></div>
        </div>

        {/* Header */}
        <header className="admin-header">
          <h1 className="admin-page-title">Dashboard</h1>
          <div className="admin-header-right">
            <span className="admin-header-name">{adminName}</span>
            <div className="admin-header-avatar">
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
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="admin-content">
          <div className="user-list-header">
            <h2 className="user-list-title">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
              </svg>
              User List
            </h2>
          </div>

          <div className="user-list-section">
            <div className="section-actions">
              <div className="search-box">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8"></circle>
                  <path d="m21 21-4.35-4.35"></path>
                </svg>
                <input
                  type="text"
                  placeholder="Search user.."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                />
              </div>

              {/* ✅ Periods button (tetap button yang sama, tambah dropdown kecil) */}
              <div style={{ position: "relative" }}>
                <button
                  className="period-btn"
                  type="button"
                  onClick={() => setPeriodOpen((s) => !s)}
                  aria-expanded={periodOpen}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                    <line x1="16" y1="2" x2="16" y2="6"></line>
                    <line x1="8" y1="2" x2="8" y2="6"></line>
                    <line x1="3" y1="10" x2="21" y2="10"></line>
                  </svg>
                  Periods
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </button>

                {periodOpen && (
                  <div
                    style={{
                      position: "absolute",
                      right: 0,
                      marginTop: 8,
                      zIndex: 20,
                      background: "rgba(30, 30, 40, 0.95)",
                      border: "1px solid rgba(255,255,255,0.12)",
                      borderRadius: 10,
                      overflow: "hidden",
                      minWidth: 160,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectPeriod("weekly")}
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        textAlign: "left",
                        background: "transparent",
                        color: "white",
                        border: "none",
                        cursor: "pointer",
                        opacity: activeFilter === "weekly" ? 1 : 0.85,
                      }}
                    >
                      Weekly
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectPeriod("monthly")}
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        textAlign: "left",
                        background: "transparent",
                        color: "white",
                        border: "none",
                        cursor: "pointer",
                        opacity: activeFilter === "monthly" ? 1 : 0.85,
                      }}
                    >
                      Monthly
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectPeriod("yearly")}
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        textAlign: "left",
                        background: "transparent",
                        color: "white",
                        border: "none",
                        cursor: "pointer",
                        opacity: activeFilter === "yearly" ? 1 : 0.85,
                      }}
                    >
                      Yearly
                    </button>
                  </div>
                )}
              </div>

              <button className="refresh-btn" onClick={handleRefresh} title="Refresh data" type="button">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="23 4 23 10 17 10"></polyline>
                  <polyline points="1 20 1 14 7 14"></polyline>
                  <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
                </svg>
              </button>
            </div>

            {/* loading/error kecil tanpa ubah layout */}
            {loading && <div style={{ marginTop: 12 }}>Loading users...</div>}
            {!loading && errMsg && <div style={{ marginTop: 12 }}>{errMsg}</div>}

            <div className="user-table-container">
              <table className="user-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Birthdate</th>
                    <th>Gender</th>
                    <th>Join Date</th>
                    <th>Last Online</th>
                  </tr>
                </thead>
                <tbody>
                  {!loading && paginatedUsers.map((user) => (
                    <tr key={user.id}>
                      <td>
                        <div className="user-cell">
                          <div className="user-avatar-table">{user.avatar}</div>
                          <div className="user-details">
                            <div className="user-name-table">{user.name}</div>
                            <div className="user-email-table">{user.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>{formatBirthdate(user.birthdate)}</td>
                      <td>{user.gender}</td>
                      <td>{formatJoinDate(user.joinDate)}</td>
                      <td>{formatLastOnline(user.lastOnline?.current, user.lastOnline?.last)}</td>
                    </tr>
                  ))}

                  {!loading && !errMsg && paginatedUsers.length === 0 && (
                    <tr>
                      <td colSpan={5} style={{ padding: 18, opacity: 0.9 }}>
                        No users found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination (markup sama, tapi dinamis) */}
            <div className="pagination">
              <button className="page-btn" onClick={() => setCurrentPage(1)} disabled={safeCurrentPage === 1} type="button">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="11 17 6 12 11 7"></polyline>
                  <polyline points="18 17 13 12 18 7"></polyline>
                </svg>
              </button>

              <button className="page-btn" disabled={safeCurrentPage === 1} onClick={goPrev} type="button">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="15 18 9 12 15 6"></polyline>
                </svg>
              </button>

              {/* tombol page 1..3 tetap ada, tapi kalau totalPages kurang ya tetep aman */}
              <button
                className={`page-btn ${safeCurrentPage === 1 ? "active" : ""}`}
                onClick={() => setCurrentPage(1)}
                disabled={totalPages < 1}
                type="button"
              >
                1
              </button>
              <button
                className={`page-btn ${safeCurrentPage === 2 ? "active" : ""}`}
                onClick={() => setCurrentPage(2)}
                disabled={totalPages < 2}
                type="button"
              >
                2
              </button>
              <button
                className={`page-btn ${safeCurrentPage === 3 ? "active" : ""}`}
                onClick={() => setCurrentPage(3)}
                disabled={totalPages < 3}
                type="button"
              >
                3
              </button>

              <button className="page-btn" onClick={goNext} disabled={safeCurrentPage >= totalPages} type="button">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="9 18 15 12 9 6"></polyline>
                </svg>
              </button>

              <button
                className="page-btn"
                onClick={() => setCurrentPage(Math.min(3, totalPages))}
                disabled={safeCurrentPage >= totalPages}
                type="button"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="13 17 18 12 13 7"></polyline>
                  <polyline points="6 17 11 12 6 7"></polyline>
                </svg>
              </button>
            </div>

            {/* info kecil total */}
            <div style={{ marginTop: 10, opacity: 0.85 }}>
              Showing {paginatedUsers.length} of {filteredUsers.length} users • Period: {mapTimeframe(activeFilter)}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminDashboard;
