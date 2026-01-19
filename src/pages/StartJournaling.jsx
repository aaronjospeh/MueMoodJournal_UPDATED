import React, { useState } from "react";
import DashboardHeader from "../components/DashboardHeader.jsx";
import DashboardSidebar from "../components/DashboardSidebar.jsx";
import Footer from "../components/Footer.jsx";
import "./UserDashboard.css";
import "./StartJournaling.css";
import { useAuth } from "../context/Auth.jsx";
import { http } from "../api/http";

const StartJournaling = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [entry, setEntry] = useState("");
  const [shareQuote, setShareQuote] = useState("");

  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState("");

  // ===== modal quote =====
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);
  const [recommendedQuote, setRecommendedQuote] = useState(null); // { text, author, category, ... }

  const { user } = useAuth();
  const userName = user?.username || "Agatha Valerie";

  const toggleSidebar = () => setSidebarOpen((prev) => !prev);

  const closeQuoteModal = () => {
    setQuoteModalOpen(false);
    setRecommendedQuote(null);
  };

  const handleSave = async () => {
    setErrMsg("");

    const t = title.trim();
    const c = entry.trim();
    const q = shareQuote.trim();

    if (!t || !c) {
      setErrMsg("Title dan journal content wajib diisi.");
      return;
    }

    const payload = {
      title: t,
      content: c,
      ...(q ? { quote: q } : {}), // quote optional
    };

    try {
      setLoading(true);

      const res = await http.post("/journal", payload, {
        validateStatus: () => true,
      });

      if (res.status === 201 || res.status === 200) {
        const recoQuote = res.data?.data?.quote || null;

        // reset form
        setTitle("");
        setEntry("");
        setShareQuote("");

        // notif sukses singkat
        alert("Journal saved!");

        // kalau ada recommended quote, munculin modal
        if (recoQuote?.text) {
          setRecommendedQuote(recoQuote);
          setQuoteModalOpen(true);
        }

        return;
      }

      const msg =
        res.data?.errors?.message ||
        res.data?.message ||
        `Gagal menyimpan journal (HTTP ${res.status})`;
      setErrMsg(msg);
    } catch (e) {
      const msg =
        e?.response?.data?.errors?.message ||
        e?.message ||
        "Network error saat menyimpan journal.";
      setErrMsg(msg);
    } finally {
      setLoading(false);
    }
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
      <DashboardSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
          role="button"
          tabIndex={0}
          aria-label="Close sidebar"
          onKeyDown={(e) => (e.key === "Enter" ? setSidebarOpen(false) : null)}
        />
      )}

      <main className="dashboard-content">
        <section>
          <div className="content-wrapper">
            <h2 className="section-title">How's your day?</h2>

            {errMsg && <p style={{ marginTop: 12 }}>{errMsg}</p>}

            <div className="journal-box">
              <input
                className="journal-title"
                placeholder="Title of your journal.."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />

              <textarea
                className="journal-textarea"
                value={entry}
                onChange={(e) => setEntry(e.target.value)}
                rows={10}
                placeholder="Spill what you feel today.."
              />

              <textarea
                className="journal-quotes"
                value={shareQuote}
                onChange={(e) => setShareQuote(e.target.value)}
                rows={3}
                placeholder="Quotes you wanna share.. (optional)"
              />

              <div className="journal-actions">
                <button
                  type="button"
                  className="save-btn"
                  onClick={handleSave}
                  disabled={loading}
                  aria-busy={loading}
                >
                  {loading ? "Saving..." : "Save Entry"}
                </button>
              </div>
            </div>
          </div>
        </section>

        <Footer />
      </main>

      {/* ===== MODAL POPUP QUOTE (tengah) ===== */}
      {quoteModalOpen && recommendedQuote && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Recommended Quote"
          onClick={closeQuoteModal}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
            zIndex: 9999,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "min(560px, 92vw)",
              borderRadius: 18,
              padding: 20,
              background: "rgba(20, 20, 20, 0.92)",
              border: "1px solid rgba(255,255,255,0.15)",
              boxShadow: "0 20px 60px rgba(0,0,0,0.55)",
              backdropFilter: "blur(8px)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "start",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: 18 }}>Your Recommended Quote</h3>
                {recommendedQuote.category && (
                  <p style={{ margin: "6px 0 0", opacity: 0.8, fontSize: 12 }}>
                    Mood: {recommendedQuote.category}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={closeQuoteModal}
                aria-label="Close quote popup"
                style={{
                  background: "transparent",
                  border: "1px solid rgba(255,255,255,0.2)",
                  color: "inherit",
                  borderRadius: 10,
                  padding: "6px 10px",
                  cursor: "pointer",
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ marginTop: 14 }}>
              <p style={{ margin: 0, fontSize: 16, lineHeight: 1.6 }}>
                “{recommendedQuote.text}”
              </p>
              <p style={{ margin: "10px 0 0", opacity: 0.85 }}>
                — {recommendedQuote.author || "Unknown"}
              </p>
            </div>

            <div style={{ marginTop: 18, display: "flex", justifyContent: "flex-end" }}>
              <button
                type="button"
                onClick={closeQuoteModal}
                style={{
                  background: "rgba(255,255,255,0.1)",
                  border: "1px solid rgba(255,255,255,0.2)",
                  color: "inherit",
                  borderRadius: 12,
                  padding: "10px 14px",
                  cursor: "pointer",
                }}
              >
                Nice, thanks ✨
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StartJournaling;
