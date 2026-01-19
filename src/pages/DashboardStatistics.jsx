import React, { useEffect, useMemo, useState } from "react";
import DashboardHeader from "../components/DashboardHeader.jsx";
import DashboardSidebar from "../components/DashboardSidebar.jsx";
import Footer from "../components/Footer.jsx";
import MoodChart from "../components/MoodChart.jsx";
import "./UserDashboard.css";
import "./DashboardStatistics.css";
import { useAuth } from "../context/Auth.jsx";
import { http } from "../api/http";

const mapTimeframe = (period) => {
  if (period === "weekly") return "week";
  if (period === "monthly") return "month";
  if (period === "yearly") return "year";
  return "week";
};

const DashboardStatistics = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user } = useAuth();
  const userName = user?.username || "Agatha Valerie";

  const [activeFilter, setActiveFilter] = useState("yearly");
  const [filterOpen, setFilterOpen] = useState(false);

  const toggleSidebar = () => setSidebarOpen((prev) => !prev);

  // ✅ summary state
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [errMsg, setErrMsg] = useState("");
  const [totals, setTotals] = useState({ totalJournals: 0, totalQuotesShared: 0 });

  const timeframe = useMemo(() => mapTimeframe(activeFilter), [activeFilter]);

  const handleFilterSelect = (filter) => {
    setActiveFilter(filter);
    setFilterOpen(false);
  };

  // ✅ HIT API sendiri untuk summary (totals)
  useEffect(() => {
    let alive = true;

    const fetchSummary = async () => {
      setLoadingSummary(true);
      setErrMsg("");

      try {
        const res = await http.get("/journal/mood-stats", {
          params: { timeframe },
          validateStatus: () => true,
        });

        if (!alive) return;

        if (res.status === 200 && res.data?.code === 200) {
          const payload = res.data?.data || {};
          setTotals({
            totalJournals: Number(payload.totalJournals || 0),
            totalQuotesShared: Number(payload.totalQuotesShared || 0),
          });
          return;
        }

        setTotals({ totalJournals: 0, totalQuotesShared: 0 });
        setErrMsg(res.data?.errors?.message || `Failed to load summary (HTTP ${res.status}).`);
      } catch {
        if (!alive) return;
        setTotals({ totalJournals: 0, totalQuotesShared: 0 });
        setErrMsg("Failed to load summary. Check network / server.");
      } finally {
        if (alive) setLoadingSummary(false);
      }
    };

    fetchSummary();
    return () => {
      alive = false;
    };
  }, [timeframe]);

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
        <section className="stats-page">
          <div className="content-wrapper">
            <h2 className="section-title">Statistic</h2>

            <div className="stats-panel">
              <div className="stats-panel-header">
                <div className="filter-wrapper-stats">
                  <button
                    className="filter-toggle-btn-stats"
                    onClick={() => setFilterOpen(!filterOpen)}
                    aria-label="Filter"
                    type="button"
                  >
                    {activeFilter.charAt(0).toUpperCase() + activeFilter.slice(1)} ▼
                  </button>

                  {filterOpen && (
                    <div className="filter-dropdown-stats">
                      <button
                        className={`filter-option-stats ${activeFilter === "weekly" ? "active" : ""}`}
                        onClick={() => handleFilterSelect("weekly")}
                        type="button"
                      >
                        Weekly
                      </button>
                      <button
                        className={`filter-option-stats ${activeFilter === "monthly" ? "active" : ""}`}
                        onClick={() => handleFilterSelect("monthly")}
                        type="button"
                      >
                        Monthly
                      </button>
                      <button
                        className={`filter-option-stats ${activeFilter === "yearly" ? "active" : ""}`}
                        onClick={() => handleFilterSelect("yearly")}
                        type="button"
                      >
                        Yearly
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="stats-chart-placeholder">
                {/* ✅ MoodChart fetch sendiri */}
                <MoodChart period={activeFilter} />
              </div>
            </div>

            {errMsg && <div style={{ marginTop: 10 }}>{errMsg}</div>}

            <div className="stats-summary">
              <div className="summary-section">
                <h3 className="summary-title">Journal</h3>
                <div className="summary-card journal-card">
                  <div className="summary-value">
                    {loadingSummary ? "..." : totals.totalJournals}
                  </div>
                  <p className="summary-text">
                    This is the total number of your journal entries during the specified period.
                  </p>
                </div>
              </div>

              <div className="summary-section">
                <h3 className="summary-title">Quotes</h3>
                <div className="summary-card quotes-card">
                  <div className="summary-value">
                    {loadingSummary ? "..." : totals.totalQuotesShared}
                  </div>
                  <p className="summary-text">
                    This is the number of your quotes during the specified period.
                  </p>
                </div>
              </div>
            </div>

          </div>
        </section>

        <Footer />
      </main>
    </div>
  );
};

export default DashboardStatistics;
