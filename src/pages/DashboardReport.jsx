import React, { useEffect, useMemo, useState } from "react";
import DashboardHeader from "../components/DashboardHeader.jsx";
import DashboardSidebar from "../components/DashboardSidebar.jsx";
import Footer from "../components/Footer.jsx";
import "./UserDashboard.css";
import "./DashboardReport.css";
import { http } from "../api/http";
import { useAuth } from "../context/Auth.jsx";

// ===== mapping mood backend -> quoteType CSS lama kamu =====
const moodToQuoteType = (mood) => {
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

const formatDate = (iso) => {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });
};

// FE filter name -> backend timeframe value
const mapTimeframe = (activeFilter) => {
  if (activeFilter === "weekly") return "week";
  if (activeFilter === "monthly") return "month";
  if (activeFilter === "yearly") return "year";
  return "week";
};

const DashboardReport = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user } = useAuth();
  const [userName] = useState(user?.username || "Agatha Valerie");
  const [activeFilter, setActiveFilter] = useState("weekly");
  const [filterOpen, setFilterOpen] = useState(false);
  const toggleSidebar = () => setSidebarOpen((prev) => !prev);

  // search UI
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // data state
  const [journals, setJournals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState("");

  const handleFilterSelect = (filter) => {
    setActiveFilter(filter);
    setFilterOpen(false);
  };

  // search apply ketika tombol search diklik / enter
  const handleSearch = () => {
    setSearchQuery(searchInput.trim().toLowerCase());
  };

  // ✅ fetch dari backend HANYA untuk timeframe
  useEffect(() => {
    let alive = true;

    const fetchJournals = async () => {
      setLoading(true);
      setErrMsg("");

      try {
        const timeframe = mapTimeframe(activeFilter);

        const res = await http.get("/journal", {
          params: { timeframe }, // <-- BE timeframe sudah bisa
          validateStatus: () => true,
        });

        if (!alive) return;

        if (res.status === 200) {
          const list = Array.isArray(res.data?.data) ? res.data.data : [];
          setJournals(list);
          return;
        }

        setJournals([]);
        setErrMsg(`Failed to load journals (HTTP ${res.status}).`);
      } catch (e) {
        if (!alive) return;
        setJournals([]);
        setErrMsg("Failed to load journals. Check network / server.");
      } finally {
        if (alive) setLoading(false);
      }
    };

    fetchJournals();

    return () => {
      alive = false;
    };
  }, [activeFilter]);

  // ✅ search FE (client-side)
  const filteredJournals = useMemo(() => {
    if (!searchQuery) return journals;

    return journals.filter((j) => {
      const t = String(j.title || "").toLowerCase();
      const c = String(j.content || "").toLowerCase();
      const m = String(j.mood || "").toLowerCase();
      return t.includes(searchQuery) || c.includes(searchQuery) || m.includes(searchQuery);
    });
  }, [journals, searchQuery]);

  // ===== build reports view (styling tetap) =====
  const reports = useMemo(() => {
    return filteredJournals.map((j) => {
      const mood = j.mood || "-";
      return {
        id: j.journal_id,
        title: j.title || "-",
        content: j.content || "-",
        date: formatDate(j.createdAt),
        moods: mood,
        quoteType: moodToQuoteType(mood),
      };
    });
  }, [filteredJournals]);

  return (
    <div className="dashboard-page">
      <div className="bg-circles-container" aria-hidden="true">
        <div className="bubble bubble-1"></div>
        <div className="bubble bubble-2"></div>
        <div className="bubble bubble-3"></div>
        <div className="bubble bubble-4"></div>
        <div className="bubble bubble-5"></div>
      </div>

      <DashboardHeader onMenuToggle={toggleSidebar} userName={userName} />
      <DashboardSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)}></div>}

      <main className="dashboard-content">
        <section className="report-page">
          <div className="content-wrapper">
            <h2 className="section-title">Journal Report</h2>

            <div className="report-toolbar">
              <div className="search-wrapper">
                <input
                  className="search-input"
                  placeholder="Search..."
                  aria-label="Search reports"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  onKeyDown={(e) => (e.key === "Enter" ? handleSearch() : null)}
                />
                <button className="search-btn" aria-label="Search" type="button" onClick={handleSearch}>
                  🔍
                </button>
              </div>

              <div className="filter-wrapper">
                <button
                  className="filter-toggle-btn"
                  onClick={() => setFilterOpen(!filterOpen)}
                  aria-label="Filter"
                  type="button"
                >
                  🔽
                </button>

                {filterOpen && (
                  <div className="filter-dropdown">
                    <button
                      className={`filter-option ${activeFilter === "weekly" ? "active" : ""}`}
                      onClick={() => handleFilterSelect("weekly")}
                      type="button"
                    >
                      Weekly
                    </button>
                    <button
                      className={`filter-option ${activeFilter === "monthly" ? "active" : ""}`}
                      onClick={() => handleFilterSelect("monthly")}
                      type="button"
                    >
                      Monthly
                    </button>
                    <button
                      className={`filter-option ${activeFilter === "yearly" ? "active" : ""}`}
                      onClick={() => handleFilterSelect("yearly")}
                      type="button"
                    >
                      Yearly
                    </button>
                  </div>
                )}
              </div>
            </div>

            {loading && <p style={{ marginTop: 12 }}>Loading reports...</p>}
            {!loading && errMsg && <p style={{ marginTop: 12 }}>{errMsg}</p>}

            <div className="report-list">
              {!loading &&
                reports.map((report) => (
                  <div key={report.id} className="report-item">
                    <div className="report-item-left">
                      {/* kamu pakai content sebagai judul tampil, tetap */}
                      <div className="report-title">{report.content}</div>
                      <div className="report-meta">Created On: {report.date}</div>
                      <div className="report-meta">Mood For Journal: {report.moods}</div>
                    </div>

                    <div className="report-item-right">
                      <div className={`quote-tag quote-${report.quoteType}`}>
                        Quote:<br />
                        {report.quoteType.charAt(0).toUpperCase() + report.quoteType.slice(1)}
                      </div>
                    </div>
                  </div>
                ))}

              {!loading && !errMsg && reports.length === 0 && (
                <p style={{ marginTop: 12 }}>No journals found for this filter.</p>
              )}
            </div>
          </div>
        </section>

        <Footer />
      </main>
    </div>
  );
};

export default DashboardReport;
