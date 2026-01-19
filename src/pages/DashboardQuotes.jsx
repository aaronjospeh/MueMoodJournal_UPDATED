import React, { useEffect, useMemo, useState } from "react";
import DashboardHeader from "../components/DashboardHeader.jsx";
import DashboardSidebar from "../components/DashboardSidebar.jsx";
import Footer from "../components/Footer.jsx";
import "./UserDashboard.css";
import "./DashboardQuotes.css";
import { http } from "../api/http"; // pastikan path sesuai
import { useAuth } from "../context/Auth.jsx";

// ====== mapping enum mood backend -> mood class lama kamu ======
// Tujuan: warna tetap sedikit (pakai CSS existing: popular/happy/sad/motivation/calm)
const moodToUiMood = (category) => {
  const c = String(category || "").toUpperCase();

  // GREEN-ish / positive => happy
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

  // GRAY-ish / sad => sad
  const SAD = new Set(["SADNESS", "GRIEF", "DISAPPOINTMENT", "REMORSE", "EMBARRASSMENT"]);

  // RED-ish / tense => motivation (biar warnanya ga nambah, pakai existing)
  const MOTIVATION = new Set(["ANGER", "ANNOYANCE", "DISAPPROVAL", "DISGUST", "FEAR", "NERVOUSNESS"]);

  // BLUE-ish / calm / netral => calm
  const CALM = new Set(["NEUTRAL", "CONFUSION", "CURIOSITY", "REALIZATION", "SURPRISE"]);

  if (HAPPY.has(c)) return "happy";
  if (SAD.has(c)) return "sad";
  if (MOTIVATION.has(c)) return "motivation";
  if (CALM.has(c)) return "calm";
  return "popular"; // default
};

const DashboardQuotes = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user } = useAuth();
  const [userName] = useState(user?.username || "Agatha Valerie");
  const toggleSidebar = () => setSidebarOpen((prev) => !prev);

  // ===== UI state (styling tetap) =====
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState(""); // trigger fetch
  const [limit] = useState(12); // kamu bisa ubah, tapi UI tidak diubah

  // ===== data =====
  const [quotes, setQuotes] = useState([]); // sudah berbentuk {text, mood, ...}
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState("");

  const fetchQuotes = async (q) => {
    setLoading(true);
    setErrMsg("");
    try {
      const res = await http.get("/quote", {
        params: {
          search_query: q || undefined,
          limit,
        },
        validateStatus: () => true,
      });

      if (res.status === 200) {
        const list = Array.isArray(res.data?.data) ? res.data.data : [];
        // ubah response backend -> format UI lama
        const mapped = list.map((item) => ({
          quote_id: item.quote_id,
          text: item.text,
          author: item.author,
          category: item.category,
          mood: moodToUiMood(item.category), // <- ini yang bikin warna “kelompok”
        }));
        setQuotes(mapped);
        return;
      }

      setQuotes([]);
      setErrMsg(`Failed to load quotes (HTTP ${res.status}).`);
    } catch (e) {
      setQuotes([]);
      setErrMsg("Failed to load quotes. Check network / server.");
    } finally {
      setLoading(false);
    }
  };

  // initial load + when query changes
  useEffect(() => {
    fetchQuotes(searchQuery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery]);

  const handleSearch = () => {
    setSearchQuery(searchInput.trim());
  };

  // (optional) enter = search, tanpa ubah styling
  const onSearchKeyDown = (e) => {
    if (e.key === "Enter") handleSearch();
  };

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
        <section className="quotes-page">
          <div className="content-wrapper">
            <h2 className="section-title">Hall of Quotes</h2>

            {/* ===== markup tetap sama ===== */}
            <div className="quotes-toolbar">
              <div className="search-wrapper">
                <input
                  className="search-input"
                  placeholder="Search quotes..."
                  aria-label="Search quotes"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  onKeyDown={onSearchKeyDown}
                />
                <button className="search-btn" aria-label="Search" type="button" onClick={handleSearch}>
                  🔍
                </button>
              </div>

              {/* pills tetap sama (tidak ubah styling) */}
              <div className="filter-pills">
                <button className="pill pill-popular" type="button">Popular</button>
                <button className="pill pill-happy" type="button">Happy</button>
                <button className="pill pill-sad" type="button">Sad</button>
                <button className="pill pill-motivation" type="button">Motivation</button>
                <button className="pill pill-calm" type="button">Calm</button>
              </div>
            </div>

            {/* info status (tidak mengubah CSS utama, cuma teks) */}
            {loading && <p style={{ marginTop: 12 }}>Loading quotes...</p>}
            {!loading && errMsg && <p style={{ marginTop: 12 }}>{errMsg}</p>}
          </div>

          <div className="quotes-list">
            {quotes.map((quote) => (
              <div key={quote.quote_id} className={`quote-list-card mood-${quote.mood}`}>
                <p className="quote-list-text">“{quote.text}”</p>
              </div>
            ))}

            {!loading && !errMsg && quotes.length === 0 && (
              <p style={{ opacity: 0.85, padding: "0 20px" }}>No quotes found.</p>
            )}
          </div>
        </section>

        <Footer />
      </main>
    </div>
  );
};

export default DashboardQuotes;
