import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  http,
  getAccessToken,
  setAccessToken as persistAccessToken,
  clearRefreshCookie,
  setRefreshCookie,
} from "../api/http";

const AuthContext = createContext(null);

// helper baca cookie non-HttpOnly
const getCookie = (name) => {
  const m = document.cookie.match(new RegExp("(^| )" + name + "=([^;]+)"));
  return m ? decodeURIComponent(m[2]) : null;
};

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [accessToken, setAccessTokenState] = useState(getAccessToken());
  const [authReady, setAuthReady] = useState(false);

  // simpan token ke storage + state
  const syncToken = (token) => {
    persistAccessToken(token);
    setAccessTokenState(token || null);
  };

  // ambil profile "me" dan simpan ke state user
  const getProfile = async () => {
    const res = await http.get("/auth/me", { validateStatus: () => true });

    if (res.status === 200 && res.data?.code === 200) {
      setUser(res.data?.data || null);
      return res.data?.data || null;
    }

    // kalau unauthorized, berarti token invalid
    if (res.status === 401 || res.status === 403) {
      setUser(null);
      syncToken(null);
      return null;
    }

    // status lain: biarin user state tetap, tapi lempar error biar page bisa handle kalau butuh
    throw new Error(
      res.data?.errors?.message || `Failed to load profile (HTTP ${res.status})`
    );
  };

  // refresh access token pakai refresh_token dari cookie
  const refreshAccessToken = async () => {
    const rt = getCookie("refresh_token");
    if (!rt) return null;

    const res = await http.post(
      "/auth/refresh-token",
      { refresh_token: rt }, // ✅ kirim JSON (lebih aman dari GET body problem)
      { validateStatus: () => true }
    );

    if (res.status === 200) {
      const newToken = res.data?.data?.access_token;
      if (newToken) {
        syncToken(newToken);
        return newToken;
      }
    }

    // kalau gagal refresh, anggap belum login
    syncToken(null);
    setUser(null);
    return null;
  };

  // init app
  useEffect(() => {
    let alive = true;

    const init = async () => {
      try {
        const token = getAccessToken();

        // 1) kalau ada access token -> coba ambil profile
        if (token) {
          if (!alive) return;
          syncToken(token);
          await getProfile().catch(() => {});
          if (!alive) return;
          setAuthReady(true);
          return;
        }

        // 2) kalau ga ada access token -> coba refresh -> lalu getProfile
        const newToken = await refreshAccessToken();
        if (!alive) return;

        if (newToken) {
          await getProfile().catch(() => {});
        }

        if (!alive) return;
        setAuthReady(true);
      } catch (e) {
        if (!alive) return;
        // swallow: anggap belum login
        syncToken(null);
        setUser(null);
        setAuthReady(true);
      }
    };

    init();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // login: simpan token + cookie refresh + ambil user
  const login = async ({ email, password }) => {
    const res = await http.post("/auth/login", { username: email, password });

    const at = res.data?.data?.access_token;
    const rt = res.data?.data?.refresh_token;

    if (!at) throw new Error("Login gagal: access_token tidak ada");

    syncToken(at);
    if (rt) setRefreshCookie(rt);

    // ✅ langsung fetch me supaya route lain bisa pakai user
    await getProfile();

    return res.data;
  };

  const logout = () => {
    syncToken(null);
    clearRefreshCookie();
    setUser(null);
  };

  const value = useMemo(
    () => ({
      user,
      accessToken,
      isAuthenticated: !!accessToken,
      authReady,
      login,
      logout,
      setUser,
      getProfile, // ✅ bisa dipakai page lain
      refreshProfile: getProfile, // alias enak dipakai
      // ✅ role helpers
      role: user?.role || null,
      hasRole: (roles = []) => {
        const r = String(user?.role || "").toLowerCase();
        return roles.map((x) => String(x).toLowerCase()).includes(r);
      },
    }),
    [user, accessToken, authReady]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
