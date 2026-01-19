import React, { useEffect, useMemo, useState } from "react";
import AdminSidebar from "../components/AdminSidebar.jsx";
import "./AdminLogs.css";
import { http } from "../api/http.js";
import { useAuth } from "../context/Auth"; // tambahkan import ini

// ===== mood group (sama konsep kayak moodToQuoteType kamu) =====
const moodToGroup = (mood) => {
  const m = String(mood || "").toUpperCase();

  const HAPPY = new Set([
    "ADMIRATION",
    "AMUSEMENT",
    "APPROVAL",
    "CARING",
    "GRATITUDE",
    "JOY",
    "LOVE",
    "OPTIMISM",
    "PRIDE",
    "RELIEF",
    "DESIRE",
    "EXCITEMENT",
  ]);

  const SAD = new Set(["SADNESS", "GRIEF", "DISAPPOINTMENT", "REMORSE", "EMBARRASSMENT"]);
  const MOTIVATION = new Set(["ANGER", "ANNOYANCE", "DISAPPROVAL", "DISGUST", "FEAR", "NERVOUSNESS"]);
  const CALM = new Set(["NEUTRAL", "CONFUSION", "CURIOSITY", "REALIZATION", "SURPRISE"]);

  if (HAPPY.has(m)) return "happy";
  if (SAD.has(m)) return "sad";
  if (MOTIVATION.has(m)) return "motivation";
  if (CALM.has(m)) return "calm";
  return "popular";
};

// ===== group -> emoji + label text (biar ga perlu 1-1 mood) =====
const groupToEmoji = (group) => {
  if (group === "happy") return "😊";
  if (group === "sad") return "😢";
  if (group === "motivation") return "😠";
  if (group === "calm") return "😌";
  return "😐";
};

const groupToLabel = (group) => {
  // label yang ditampilin di kolom emotion
  if (group === "happy") return "Happy";
  if (group === "sad") return "Sad";
  if (group === "motivation") return "Motivation";
  if (group === "calm") return "Calm";
  return "Other";
};

// ===== format birthdate (optional) =====
const formatBirthdate = (iso) => {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });
};

const AdminLogs = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [timeframe, setTimeframe] = useState("week");
  const [logsRaw, setLogsRaw] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState("");

  // Ambil user dari context untuk konsistensi nama admin
  const { user } = useAuth();
  const adminName = user?.fullName || user?.username || user?.email || "Admin";

  const handlePrint = () => window.print();

  // ===== fetch logs by timeframe =====
  useEffect(() => {
    let alive = true;

    const fetchLogs = async () => {
      setLoading(true);
      setErrMsg("");

      try {
        const res = await http.get("/journal/history/all", {
          params: { timeframe }, // ✅ timeframe=week|month|year
          validateStatus: () => true,
        });

        if (!alive) return;

        if (res.status === 200 && res.data?.code === 200) {
          const list = Array.isArray(res.data?.data) ? res.data.data : [];
          setLogsRaw(list);
          return;
        }

        setLogsRaw([]);
        setErrMsg(res.data?.errors?.message || `Failed to load logs (HTTP ${res.status}).`);
      } catch (e) {
        if (!alive) return;
        setLogsRaw([]);
        setErrMsg("Failed to load logs. Check network / server.");
      } finally {
        if (alive) setLoading(false);
      }
    };

    fetchLogs();
    return () => {
      alive = false;
    };
  }, [timeframe]);

  // ===== map API -> UI table format kamu =====
  const logs = useMemo(() => {
    return logsRaw.map((item, idx) => {
      const mood = item?.mood || "";
      const group = moodToGroup(mood);

      return {
        id: idx + 1, // kalau API ga ada id
        emoji: groupToEmoji(group),
        emotion: groupToLabel(group), // ini dipakai class emotion-xxx
        moodRaw: mood, // kalau mau dipakai search
        journalReport: item?.content || "-",
        birthdate: formatBirthdate(item?.user?.birthDate),
        gender: item?.user?.gender ? String(item.user.gender).toUpperCase() : "-",
        quotesSaved: item?.quote?.text
          ? `"${item.quote.text}" — ${item.quote.author || "Unknown"}`
          : "-",
      };
    });
  }, [logsRaw]);

  // ===== FE search (journal content / mood / gender / quote) =====
  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return logs;

    return logs.filter((l) => {
      const a = String(l.journalReport || "").toLowerCase();
      const b = String(l.moodRaw || "").toLowerCase();
      const c = String(l.emotion || "").toLowerCase();
      const d = String(l.gender || "").toLowerCase();
      const e = String(l.quotesSaved || "").toLowerCase();
      return a.includes(q) || b.includes(q) || c.includes(q) || d.includes(q) || e.includes(q);
    });
  }, [logs, searchQuery]);

  return (
    <div className="admin-logs-page">
      <AdminSidebar />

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
          <h1 className="admin-page-title">Input Logs</h1>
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
          <div className="logs-list-header">
            <h2 className="logs-list-title">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <polyline points="14 2 14 8 20 8"></polyline>
                <line x1="16" y1="13" x2="8" y2="13"></line>
                <line x1="16" y1="17" x2="8" y2="17"></line>
                <polyline points="10 9 9 9 8 9"></polyline>
              </svg>
              Input List
            </h2>
          </div>

          <div className="logs-list-section">
            <div className="section-actions">
              <div className="search-box">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8"></circle>
                  <path d="m21 21-4.35-4.35"></path>
                </svg>
                <input
                  type="text"
                  placeholder="Search log.."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              {/* ✅ timeframe toggle simple (tanpa ubah CSS tombol, masih class emoji-btn) */}
              <button
                className="emoji-btn"
                type="button"
                onClick={() => setTimeframe((p) => (p === "week" ? "month" : p === "month" ? "year" : "week"))}
                title="Toggle timeframe week/month/year"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                  <line x1="16" y1="2" x2="16" y2="6"></line>
                  <line x1="8" y1="2" x2="8" y2="6"></line>
                  <line x1="3" y1="10" x2="21" y2="10"></line>
                </svg>
                {timeframe.toUpperCase()}
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </button>

              <button className="print-btn" onClick={handlePrint} title="Print logs" type="button">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="6 9 6 2 18 2 18 9"></polyline>
                  <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path>
                  <rect x="6" y="14" width="12" height="8"></rect>
                </svg>
                Print
              </button>

              <button className="camera-btn" onClick={() => window.location.reload()} title="Refresh data" type="button">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="23 4 23 10 17 10"></polyline>
                  <polyline points="1 20 1 14 7 14"></polyline>
                  <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
                </svg>
              </button>
            </div>

            {loading && <p style={{ marginTop: 12 }}>Loading logs...</p>}
            {!loading && errMsg && <p style={{ marginTop: 12 }}>{errMsg}</p>}

            <div className="logs-table-container">
              <table className="logs-table">
                <thead>
                  <tr>
                    <th>Emojis</th>
                    <th>Journal Report</th>
                    <th>Birthdate</th>
                    <th>Gender</th>
                    <th>Quotes Saved</th>
                  </tr>
                </thead>

                <tbody>
                  {!loading &&
                    filteredLogs.map((log) => (
                      <tr key={log.id}>
                        <td>
                          <div className="emoji-cell">
                            <span className="emoji-icon">{log.emoji}</span>

                            {/* ✅ class tetap emotion-xxx, tapi sekarang xxx = happy/sad/motivation/calm/other */}
                            <span className={`emotion-label emotion-${String(log.emotion || "").toLowerCase()}`}>
                              {log.emotion}
                            </span>
                          </div>
                        </td>

                        <td className="journal-text">{log.journalReport}</td>
                        <td>{log.birthdate}</td>
                        <td>{log.gender}</td>
                        <td className="quote-text">{log.quotesSaved}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            {!loading && !errMsg && filteredLogs.length === 0 && <p style={{ marginTop: 12 }}>No logs found.</p>}

            {/* pagination kamu biarin dulu; kalau mau real pagination dari BE nanti kita update */}
            <div className="pagination">
              <button className="page-btn" onClick={() => setCurrentPage(1)} type="button">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="11 17 6 12 11 7"></polyline>
                  <polyline points="18 17 13 12 18 7"></polyline>
                </svg>
              </button>
              <button
                className="page-btn"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                type="button"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="15 18 9 12 15 6"></polyline>
                </svg>
              </button>
              <button className={`page-btn ${currentPage === 1 ? "active" : ""}`} onClick={() => setCurrentPage(1)} type="button">
                1
              </button>
              <button className={`page-btn ${currentPage === 2 ? "active" : ""}`} onClick={() => setCurrentPage(2)} type="button">
                2
              </button>
              <button className={`page-btn ${currentPage === 3 ? "active" : ""}`} onClick={() => setCurrentPage(3)} type="button">
                3
              </button>
              <button className="page-btn" onClick={() => setCurrentPage((p) => p + 1)} type="button">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="9 18 15 12 9 6"></polyline>
                </svg>
              </button>
              <button className="page-btn" onClick={() => setCurrentPage(3)} type="button">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="13 17 18 12 13 7"></polyline>
                  <polyline points="6 17 11 12 6 7"></polyline>
                </svg>
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLogs;
