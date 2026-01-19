import React, { useEffect, useMemo, useState } from "react";
import BgBubbles from "../components/BgBubbles.jsx";
import DashboardHeader from "../components/DashboardHeader.jsx";
import DashboardSidebar from "../components/DashboardSidebar.jsx";
import "./UserProfile.css";
import { http } from "../api/http";

const formatLastLogin = (iso) => {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("en-US", {
    weekday: "long",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatBirthdateLong = (isoOrDateOnly) => {
  if (!isoOrDateOnly) return "-";
  const d = new Date(isoOrDateOnly);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
};

// ISO -> YYYY-MM-DD (buat input date)
const toDateInput = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
};

const normalizeGender = (g) => {
  const v = String(g || "").toLowerCase();
  if (v === "female" || v === "male" || v === "other") return v;
  return "male";
};

const UserProfile = () => {
  const [isEditing, setIsEditing] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errMsg, setErrMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [profileData, setProfileData] = useState({
    user_id: null,
    username: "",
    fullName: "",
    role: "",
    email: "",
    birthDate: "", // YYYY-MM-DD
    last_login_at: "",
    gender: "male",
  });

  // edit hanya 3 field sesuai aturan kamu
  const [editData, setEditData] = useState({
    fullName: "",
    birthDate: "",
    gender: "male",
  });

  const toggleSidebar = () => setSidebarOpen((prev) => !prev);

  useEffect(() => {
    let alive = true;

    const fetchMe = async () => {
      setLoading(true);
      setErrMsg("");
      setSuccessMsg("");

      try {
        const res = await http.get("/auth/me", { validateStatus: () => true });
        if (!alive) return;

        if (res.status === 200 && res.data?.code === 200) {
          const me = res.data?.data || {};

          const nextProfile = {
            user_id: me.user_id ?? null,
            username: me.username || "",
            fullName: me.fullName || "",
            role: me.role || "",
            email: me.email || "",
            birthDate: toDateInput(me.birthDate), // ISO -> YYYY-MM-DD
            last_login_at: me.last_login_at || "",
            gender: normalizeGender(me.gender),
          };

          setProfileData(nextProfile);
          setEditData({
            fullName: nextProfile.fullName,
            birthDate: nextProfile.birthDate,
            gender: nextProfile.gender,
          });
        } else {
          setErrMsg(res.data?.errors?.message || `Failed to load profile (HTTP ${res.status}).`);
        }
      } catch (e) {
        if (!alive) return;
        setErrMsg("Failed to load profile. Check network / server.");
      } finally {
        if (alive) setLoading(false);
      }
    };

    fetchMe();
    return () => {
      alive = false;
    };
  }, []);

  const userNameForHeader = useMemo(() => {
    return profileData.username || "Your Profile";
  }, [profileData.username]);

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditData((prev) => ({ ...prev, [name]: value }));
  };

  const handleCancel = () => {
    setEditData({
      fullName: profileData.fullName,
      birthDate: profileData.birthDate,
      gender: profileData.gender,
    });
    setIsEditing(false);
    setErrMsg("");
    setSuccessMsg("");
  };

  const handleSaveChanges = async () => {
    setSaving(true);
    setErrMsg("");
    setSuccessMsg("");

    // ✅ sesuai contoh Postman kamu
    const payload = {
      birthDate: editData.birthDate, // "2002-08-20"
      fullName: editData.fullName,
      gender: editData.gender, // "female" | "male" | "other"
    };

    try {
      const res = await http.put("/auth/me/update", payload, { validateStatus: () => true });

      if (res.status === 200 && res.data?.code === 200) {
        const updated = res.data?.data || {};

        // response update kamu kadang cuma balikin sebagian field,
        // jadi kita merge dengan profileData biar field lain tetap ada.
        const merged = {
          ...profileData,
          user_id: updated.user_id ?? profileData.user_id,
          username: updated.username ?? profileData.username,
          fullName: updated.fullName ?? payload.fullName,
          birthDate: toDateInput(updated.birthDate) || payload.birthDate,
          gender: normalizeGender(payload.gender), // kalau response gak balikin gender tetap aman
        };

        setProfileData(merged);
        setEditData({
          fullName: merged.fullName,
          birthDate: merged.birthDate,
          gender: merged.gender,
        });

        setIsEditing(false);
        setSuccessMsg("Profile updated successfully.");
        return;
      }

      setErrMsg(res.data?.errors?.message || `Update failed (HTTP ${res.status}).`);
    } catch (e) {
      setErrMsg("Update failed. Check network / server.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="user-profile-page">
      <BgBubbles />

      <DashboardHeader onMenuToggle={toggleSidebar} userName={userNameForHeader} />
      <DashboardSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)}></div>}

      <main className="user-profile-container">
        <div className="profile-content">
          <h1>Your Profile</h1>

          {loading && <p style={{ marginTop: 12 }}>Loading profile...</p>}
          {!loading && errMsg && <p style={{ marginTop: 12 }}>{errMsg}</p>}
          {!loading && successMsg && <p style={{ marginTop: 12 }}>{successMsg}</p>}

          {!loading && !errMsg && (
            <>
              {/* User Info Card */}
              <div className="profile-card user-info-card">
                <div className="user-avatar">
                  <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
                    <circle cx="40" cy="40" r="40" fill="rgba(221, 170, 251, 0.2)" />
                    <circle cx="40" cy="28" r="14" fill="rgba(221, 170, 251, 0.4)" />
                    <path
                      d="M56 60c0-8.84-7.16-16-16-16s-16 7.16-16 16"
                      fill="rgba(221, 170, 251, 0.4)"
                    />
                  </svg>
                </div>

                <div className="user-info-text">
                  <h2>{profileData.fullName || profileData.username || "-"}</h2>
                  <p className="last-login">Last Login {formatLastLogin(profileData.last_login_at)}</p>
                </div>
              </div>

              {/* Profile Details Card */}
              <div className="profile-card profile-details-card">
                {isEditing ? (
                  <div className="edit-mode">
                    <div className="edit-group">
                      <label>Full Name</label>
                      <input
                        type="text"
                        name="fullName"
                        value={editData.fullName}
                        onChange={handleEditChange}
                        placeholder="Full Name"
                      />
                    </div>

                    <div className="edit-group">
                      <label>Username</label>
                      <input type="text" value={profileData.username} disabled />
                    </div>

                    <div className="edit-group">
                      <label>Email</label>
                      <input type="email" value={profileData.email} disabled />
                    </div>

                    <div className="edit-group">
                      <label>Gender</label>
                      <select name="gender" value={editData.gender} onChange={handleEditChange}>
                        <option value="male">male</option>
                        <option value="female">female</option>
                        <option value="other">other</option>
                      </select>
                    </div>

                    <div className="edit-group">
                      <label>Birthdate</label>
                      <input
                        type="date"
                        name="birthDate"
                        value={editData.birthDate}
                        onChange={handleEditChange}
                      />
                    </div>

                    {/* ✅ password dihapus */}

                    <div className="edit-actions">
                      <button className="btn-save" onClick={handleSaveChanges} type="button" disabled={saving}>
                        {saving ? "Saving..." : "Save Changes"}
                      </button>
                      <button className="btn-cancel" onClick={handleCancel} type="button" disabled={saving}>
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="view-mode">
                    <div className="profile-field">
                      <span className="field-label">Full Name</span>
                      <span className="field-value">{profileData.fullName || "-"}</span>
                      <button className="edit-btn" onClick={() => setIsEditing(true)} aria-label="Edit profile" type="button">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
                        </svg>
                      </button>
                    </div>

                    <div className="profile-field">
                      <span className="field-label">Username</span>
                      <span className="field-value">{profileData.username || "-"}</span>
                    </div>

                    <div className="profile-field">
                      <span className="field-label">Email</span>
                      <span className="field-value">{profileData.email || "-"}</span>
                    </div>

                    <div className="profile-field">
                      <span className="field-label">Gender</span>
                      <span className="field-value">{profileData.gender || "-"}</span>
                    </div>

                    <div className="profile-field">
                      <span className="field-label">Birthdate</span>
                      <span className="field-value">{formatBirthdateLong(profileData.birthDate)}</span>
                    </div>

                    <div className="profile-field">
                      <span className="field-label">Role</span>
                      <span className="field-value">{profileData.role || "-"}</span>
                    </div>

                    <div className="profile-field">
                      <span className="field-label">Last Login</span>
                      <span className="field-value">{formatLastLogin(profileData.last_login_at)}</span>
                    </div>

                    {/* ✅ password field dihapus */}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default UserProfile;
