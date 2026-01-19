import React, { useEffect, useRef, useState } from "react";
import "./PopularQuotesSection.css";
import { http, getAccessToken } from "../api/http";
import { useAuth } from "../context/Auth.jsx";

const fallbackQuotes = [
  {
    quote_id: "f1",
    text: "Journaling is writing therapy. It is the most cost-effective therapy available.",
    author: "Kathleen Adams",
  },
  {
    quote_id: "f2",
    text: "Writing is the painting of the voice.",
    author: "Voltaire",
  },
  {
    quote_id: "f3",
    text: "Your emotions make you human. Even the unpleasant ones have a purpose.",
    author: "Sabaa Tahir",
  },
  {
    quote_id: "f4",
    text: "The mind is everything. What you think, you become.",
    author: "Buddha",
  },
];

const PopularQuotesSection = () => {
  const { authReady, isAuthenticated } = useAuth();

  const [quotes, setQuotes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState("");

  const railRef = useRef(null);
  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const scrollStartRef = useRef(0);

  useEffect(() => {
    let alive = true;

    const fetchQuotes = async () => {
      if (!authReady) return;

      if (!isAuthenticated) {
        if (alive) {
          setQuotes([]);
          setErrMsg("");
          setLoading(false);
        }
        return;
      }

      const token = getAccessToken();
      if (!token) {
        if (alive) {
          setQuotes([]);
          setErrMsg("Access token missing. Please re-login.");
          setLoading(false);
        }
        return;
      }

      try {
        setLoading(true);
        setErrMsg("");

        // ✅ backend butuh body category -> pakai POST
        const res = await http.get("/quote/recomendation", {
          params: { category: "JOY" },
          validateStatus: () => true,
        });

        console.log("[quotes] status:", res.status);
        console.log("[quotes] response:", res.data);

        if (!alive) return;

        if (res.status === 200) {
          const list = res.data?.data || [];
          setQuotes(Array.isArray(list) ? list : []);
          return;
        }

        setErrMsg(
          `Failed to load quotes (HTTP ${res.status}). Showing fallback.`
        );
        setQuotes(fallbackQuotes);
      } catch (e) {
        console.log("[quotes] error:", e);
        if (!alive) return;

        const status = e?.response?.status;
        const resp = e?.response?.data;
        console.log("[quotes] error status:", status);
        console.log("[quotes] error response:", resp);

        setErrMsg("Failed to load quotes. Showing fallback.");
        setQuotes(fallbackQuotes);
      } finally {
        if (alive) setLoading(false);
      }
    };

    fetchQuotes();
    return () => {
      alive = false;
    };
  }, [authReady, isAuthenticated]);

  const handlePointerDown = (e) => {
    const rail = railRef.current;
    if (!rail) return;
    isDraggingRef.current = true;
    startXRef.current = e.clientX;
    scrollStartRef.current = rail.scrollLeft;
    rail.style.cursor = "grabbing";
    rail.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!isDraggingRef.current) return;
    const rail = railRef.current;
    if (!rail) return;

    const delta = e.clientX - startXRef.current;
    const maxScroll = rail.scrollWidth - rail.clientWidth;
    let nextScroll = scrollStartRef.current - delta;
    if (nextScroll < 0) nextScroll = 0;
    if (nextScroll > maxScroll) nextScroll = maxScroll;

    rail.scrollLeft = nextScroll;
    e.preventDefault();
  };

  const handlePointerUp = (e) => {
    if (!isDraggingRef.current) return;
    const rail = railRef.current;
    isDraggingRef.current = false;
    if (rail) {
      rail.style.cursor = "grab";
      rail.releasePointerCapture(e.pointerId);
    }
  };

  return (
    <section className="quotes-section">
      <div className="content-wrapper">
        <h2 className="section-title">Popular Quotes</h2>
        <p className="section-subtitle">
          Sometimes, a few words can calm an entire storm within. Find your
          peace in these little reminders - curated for you and your mood.
        </p>

        {!authReady && <p style={{ marginTop: 12 }}>Loading...</p>}

        {authReady && !isAuthenticated && (
          <p style={{ marginTop: 12 }}>
            Please login to see recommended quotes.
          </p>
        )}

        {authReady && isAuthenticated && (
          <>
            {loading && <p style={{ marginTop: 12 }}>Loading quotes...</p>}
            {!loading && errMsg && <p style={{ marginTop: 12 }}>{errMsg}</p>}

            {!loading && (
              <div
                className="quotes-rail"
                ref={railRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
                aria-label="Popular quotes carousel"
              >
                <div className="quotes-track">
                  {quotes.map((q) => (
                    <div
                      key={q.quote_id ?? `${q.text}-${q.author}`}
                      className="quote-card"
                    >
                      <p className="quote-text">"{q.text}"</p>
                      <p className="quote-author">— {q.author || "Unknown"}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
};

export default PopularQuotesSection;
