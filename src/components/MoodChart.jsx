import React, { useEffect, useMemo, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { http } from "../api/http";

const mapTimeframe = (period) => {
  if (period === "weekly") return "week";
  if (period === "monthly") return "month";
  if (period === "yearly") return "year";
  return "week";
};

// ===== label helpers =====
const weekdayLabel = (dateStr) => {
  if (!dateStr) return "-";
  const d = new Date(dateStr + "T00:00:00");
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-US", { weekday: "short" });
};

const monthLabel = (yyyyMM) => {
  if (!yyyyMM) return "-";
  const [y, m] = String(yyyyMM).split("-");
  const d = new Date(Number(y), Number(m) - 1, 1);
  if (Number.isNaN(d.getTime())) return yyyyMM;
  return d.toLocaleDateString("en-US", { month: "short" });
};

const formatRange = (startDate, endDate) => {
  try {
    const s = new Date(startDate + "T00:00:00");
    const e = new Date(endDate + "T00:00:00");
    if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return `${startDate} - ${endDate}`;

    const sTxt = s.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    const eTxt = e.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    return sTxt === eTxt ? sTxt : `${sTxt}–${eTxt}`;
  } catch {
    return `${startDate} - ${endDate}`;
  }
};

// ===== tooltip custom =====
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;

  const row = payload[0]?.payload;
  const total = row?.totalMoods ?? 0;
  const domMood = row?.dominantMood ?? "-";
  const domCount = row?.dominantCount ?? 0;

  return (
    <div
      style={{
        background: "rgba(40, 40, 50, 0.95)",
        border: "1px solid rgba(255,255,255,0.2)",
        borderRadius: "8px",
        color: "#fff",
        padding: "10px 12px",
      }}
    >
      <div style={{ fontSize: 12, opacity: 0.85, marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 14 }}>
        <div>
          Total moods: <strong>{total}</strong>
        </div>
        <div>
          Dominant: <strong>{domMood}</strong> ({domCount})
        </div>
      </div>
    </div>
  );
};

// ===== adapt response based on period =====
function adaptData(period, apiDataArray) {
  const list = Array.isArray(apiDataArray) ? apiDataArray : [];

  if (period === "weekly") {
    return list.map((it) => ({
      name: weekdayLabel(it.date),
      tooltipLabel: it.date,
      totalMoods: Number(it.totalMoods || 0),
      dominantMood: it.dominantMood,
      dominantCount: Number(it.dominantCount || 0),
    }));
  }

  if (period === "monthly") {
    return list.map((it, idx) => ({
      name: `Week ${idx + 1}`,
      tooltipLabel: formatRange(it.startDate, it.endDate),
      totalMoods: Number(it.totalMoods || 0),
      dominantMood: it.dominantMood,
      dominantCount: Number(it.dominantCount || 0),
    }));
  }

  // yearly
  return list.map((it) => ({
    name: monthLabel(it.month),
    tooltipLabel: it.month,
    totalMoods: Number(it.totalMoods || 0),
    dominantMood: it.dominantMood,
    dominantCount: Number(it.dominantCount || 0),
  }));
}

const MoodChart = ({ period = "weekly" }) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState("");

  const timeframe = useMemo(() => mapTimeframe(period), [period]);

  useEffect(() => {
    let alive = true;

    const fetchStats = async () => {
      setLoading(true);
      setErrMsg("");

      try {
        const res = await http.get("/journal/mood-stats", {
          params: { timeframe },
          validateStatus: () => true,
        });

        if (!alive) return;

        if (res.status === 200 && res.data?.code === 200) {
          // ✅ response baru: res.data.data = { totalJournals, totalQuotesShared, data:[...] }
          const apiList = res.data?.data?.data; // <-- ini array chart
          const mapped = adaptData(period, apiList);
          setData(mapped);
          return;
        }

        setData([]);
        setErrMsg(res.data?.errors?.message || `Failed to load chart (HTTP ${res.status}).`);
      } catch {
        if (!alive) return;
        setData([]);
        setErrMsg("Failed to load chart. Check network / server.");
      } finally {
        if (alive) setLoading(false);
      }
    };

    fetchStats();
    return () => {
      alive = false;
    };
  }, [timeframe, period]);

  return (
    <div style={{ width: "100%" }}>
      {loading && <div style={{ opacity: 0.75, fontSize: 12, marginBottom: 8 }}>Loading...</div>}
      {!loading && errMsg && <div style={{ opacity: 0.85, fontSize: 12, marginBottom: 8 }}>{errMsg}</div>}

      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
          <XAxis dataKey="name" stroke="rgba(255,255,255,0.7)" style={{ fontSize: "0.85rem" }} />
          <YAxis stroke="rgba(255,255,255,0.7)" style={{ fontSize: "0.85rem" }} allowDecimals={false} />

          <Tooltip
            content={<CustomTooltip />}
            labelFormatter={(_, __, props) => props?.payload?.[0]?.payload?.tooltipLabel || ""}
          />

          <Legend wrapperStyle={{ color: "#fff", paddingTop: "10px" }} iconType="line" />

          <Line
            type="monotone"
            dataKey="totalMoods"
            name="Total"
            stroke="#b6a261"
            strokeWidth={2.5}
            dot={{ fill: "#b6a261", r: 4 }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default MoodChart;
