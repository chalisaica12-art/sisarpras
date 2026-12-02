"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { supabase } from "@/lib/supabase";
import styles from "./page.module.css";

type Notice = {
  type: "success" | "error";
  message: string;
};

function Icon({
  children,
  size = 18,
}: {
  children: React.ReactNode;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

function UserIcon() {
  return (
    <Icon size={19}>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c.8-3.5 3.2-5.5 7-5.5s6.2 2 7 5.5" />
    </Icon>
  );
}

function CameraIcon() {
  return (
    <Icon size={15}>
      <path d="M4 7h3l1.3-2h7.4L17 7h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z" />
      <circle cx="12" cy="13" r="3.2" />
    </Icon>
  );
}

function SaveIcon() {
  return (
    <Icon size={16}>
      <path d="M5 4h12l2 2v14H5z" />
      <path d="M8 4v5h7V4" />
      <path d="M8 20v-6h8v6" />
    </Icon>
  );
}

function CheckIcon() {
  return (
    <Icon size={18}>
      <path d="m5 12 4 4L19 6" />
    </Icon>
  );
}

function AlertIcon() {
  return (
    <Icon size={18}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v5" />
      <path d="M12 16h.01" />
    </Icon>
  );
}

function TrashIcon() {
  return (
    <Icon size={15}>
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="m19 6-1 14H6L5 6" />
      <path d="M10 11v5M14 11v5" />
    </Icon>
  );
}

function CloseIcon() {
  return (
    <Icon size={17}>
      <path d="m18 6-12 12M6 6l12 12" />
    </Icon>
  );
}

function getInitial(name: string) {
  return name.trim().charAt(0).toUpperCase() || "A";
}

function getRoleLabel(value: string | null | undefined) {
  const role = String(value || "").toLowerCase();

  if (role === "admin" || role === "administrator") {
    return "Administrator";
  }

  if (role === "tu") {
    return "TU";
  }

  return value || "Administrator";
}

function getStoragePath(url: string | null) {
  if (!url) return null;

  const marker = "/storage/v1/object/public/avatars/";
  const index = url.indexOf(marker);

  if (index === -1) return null;

  return decodeURIComponent(
    url.substring(index + marker.length)
  );
}

export default function PengaturanProfilPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  const [userId, setUserId] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("Administrator");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deletingPhoto, setDeletingPhoto] = useState(false);

  const [notice, setNotice] = useState<Notice | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  function showNotice(type: Notice["type"], message: string) {
    if (noticeTimer.current) {
      clearTimeout(noticeTimer.current);
    }

    setNotice({ type, message });

    noticeTimer.current = setTimeout(() => {
      setNotice(null);
    }, 4000);
  }

  useEffect(() => {
    let mounted = true;

    async function loadProfile() {
      setLoading(true);

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (!mounted) return;

      if (authError || !user) {
        showNotice(
          "error",
          "Sesi login tidak ditemukan. Silakan login kembali."
        );
        setLoading(false);
        return;
      }

      setUserId(user.id);
      setEmail(user.email ?? "");

      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select("nama, role, avatar_url")
          .eq("id", user.id)
          .maybeSingle();

      if (!mounted) return;

      if (profileError) {
        showNotice(
          "error",
          `Gagal mengambil profil: ${profileError.message}`
        );
        setLoading(false);
        return;
      }

      setName(profile?.nama ?? "");
      setRole(getRoleLabel(profile?.role));
      setAvatarUrl(profile?.avatar_url ?? null);

      setLoading(false);
    }

    loadProfile();

    return () => {
      mounted = false;

      if (noticeTimer.current) {
        clearTimeout(noticeTimer.current);
      }
    };
  }, []);

  async function handlePhotoChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      showNotice(
        "error",
        "Format foto harus JPG, PNG, atau WebP."
      );
      event.target.value = "";
      return;
    }

    if (file.size > 3 * 1024 * 1024) {
      showNotice(
        "error",
        "Ukuran foto maksimal 3 MB."
      );
      event.target.value = "";
      return;
    }

    if (!userId) {
      showNotice(
        "error",
        "Akun belum teridentifikasi. Muat ulang halaman."
      );
      event.target.value = "";
      return;
    }

    setUploading(true);

    let uploadedPath: string | null = null;

    try {
      const extension =
        file.name.split(".").pop()?.toLowerCase() || "jpg";

      uploadedPath =
        `${userId}/${crypto.randomUUID()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(uploadedPath, file, {
          cacheControl: "3600",
          upsert: false,
          contentType: file.type,
        });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from("avatars")
        .getPublicUrl(uploadedPath);

      const newAvatarUrl = data.publicUrl;

      const { error: updateError } = await supabase
        .from("profiles")
        .update({ avatar_url: newAvatarUrl })
        .eq("id", userId);

      if (updateError) {
        await supabase.storage
          .from("avatars")
          .remove([uploadedPath]);

        uploadedPath = null;
        throw updateError;
      }

      const oldPath = getStoragePath(avatarUrl);

      if (oldPath) {
        const { error: removeError } = await supabase.storage
          .from("avatars")
          .remove([oldPath]);

        if (removeError) {
          console.error(
            "Foto lama belum berhasil dihapus:",
            removeError.message
          );
        }
      }

      setAvatarUrl(newAvatarUrl);

      showNotice(
        "success",
        "Foto profil berhasil diperbarui."
      );

      window.dispatchEvent(
        new Event("admin-profile-updated")
      );
    } catch (err) {
      const detail =
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan.";

      showNotice(
        "error",
        `Gagal mengunggah foto: ${detail}`
      );
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  async function handleDeletePhoto() {
    if (!userId || !avatarUrl) {
      setShowDeleteModal(false);
      showNotice(
        "error",
        "Belum ada foto profil yang dapat dihapus."
      );
      return;
    }

    setDeletingPhoto(true);

    try {
      const oldPath = getStoragePath(avatarUrl);

      if (!oldPath) {
        throw new Error("Lokasi foto profil tidak valid.");
      }

      const { error: updateError } = await supabase
        .from("profiles")
        .update({ avatar_url: null })
        .eq("id", userId);

      if (updateError) throw updateError;

      const { error: removeError } = await supabase.storage
        .from("avatars")
        .remove([oldPath]);

      if (removeError) {
        console.error(
          "File foto di Storage belum terhapus:",
          removeError.message
        );

        showNotice(
          "error",
          "Foto dilepas dari profil, tetapi file Storage gagal dihapus. Periksa izin DELETE Storage."
        );
      } else {
        showNotice(
          "success",
          "Foto profil berhasil dihapus."
        );
      }

      setAvatarUrl(null);
      setShowDeleteModal(false);

      window.dispatchEvent(
        new Event("admin-profile-updated")
      );
    } catch (err) {
      const detail =
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan.";

      showNotice(
        "error",
        `Gagal menghapus foto: ${detail}`
      );
    } finally {
      setDeletingPhoto(false);
    }
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!name.trim()) {
      showNotice(
        "error",
        "Nama lengkap wajib diisi."
      );
      return;
    }

    if (!userId) {
      showNotice(
        "error",
        "Akun belum teridentifikasi. Silakan login kembali."
      );
      return;
    }

    setSaving(true);

    const { error: updateError } = await supabase
      .from("profiles")
      .update({ nama: name.trim() })
      .eq("id", userId);

    setSaving(false);

    if (updateError) {
      showNotice(
        "error",
        `Gagal menyimpan profil: ${updateError.message}`
      );
      return;
    }

    setName(name.trim());

    showNotice(
      "success",
      "Perubahan profil berhasil disimpan."
    );

    window.dispatchEvent(
      new Event("admin-profile-updated")
    );
  }

  return (
    <main className={styles.page}>
      {/* NOTIFIKASI */}

      {notice && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: "fixed",
            top: "22px",
            right: "24px",
            zIndex: 10000,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "18px",
            width: "fit-content",
            minWidth: "300px",
            maxWidth: "min(480px, calc(100vw - 32px))",
            boxSizing: "border-box",
            padding: "16px 22px",
            borderRadius: "18px",
            background:
              notice.type === "success" ? "#dcfce7" : "#fee2e2",
            border:
              notice.type === "success"
                ? "1px solid #86efac"
                : "1px solid #fca5a5",
            color:
              notice.type === "success" ? "#166534" : "#991b1b",
            boxShadow:
              notice.type === "success"
                ? "0 10px 25px rgba(22, 101, 52, 0.12)"
                : "0 10px 25px rgba(153, 27, 27, 0.12)",
            fontSize: "15px",
            fontWeight: 700,
            lineHeight: 1.4,
          }}
        >
          <span style={{ flex: 1 }}>
            {notice.message}
          </span>

          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Tutup notifikasi"
            style={{
              flex: "0 0 auto",
              border: "none",
              background: "transparent",
              color: "inherit",
              fontSize: "16px",
              lineHeight: 1,
              cursor: "pointer",
            }}
          >
            ✖
          </button>
        </div>
      )}

      {/* HEADER */}

      <section className={styles.header}>
        <div>
          <h1>Profil Administrator</h1>
          <p>
            Kelola informasi profil akun administrator.
          </p>
        </div>
      </section>

      <div className={styles.container}>
        <form
          className={styles.form}
          onSubmit={handleSubmit}
        >
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <div className={styles.sectionIcon}>
                <UserIcon />
              </div>

              <div>
                <h2>Informasi Profil</h2>
                <p>
                  Informasi dasar akun administrator.
                </p>
              </div>
            </div>

            <div className={styles.profileTop}>
              <div className={styles.avatarArea}>
                <div
                  className={styles.avatar}
                  style={{
                    overflow: "hidden",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt="Foto profil Administrator"
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                      }}
                    />
                  ) : (
                    getInitial(name)
                  )}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoChange}
                  style={{ display: "none" }}
                />

                {/* TOMBOL FOTO BERJAJAR */}

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    marginTop: "12px",
                    flexWrap: "wrap",
                  }}
                >
                  <button
                    type="button"
                    className={styles.photoButton}
                    disabled={uploading || loading}
                    onClick={() =>
                      fileInputRef.current?.click()
                    }
                  >
                    <CameraIcon />
                    {uploading
                      ? "Mengunggah..."
                      : "Ubah Foto"}
                  </button>

                  <button
                    type="button"
                    className={styles.photoButton}
                    onClick={() =>
                      setShowDeleteModal(true)
                    }
                    disabled={
                      !avatarUrl ||
                      deletingPhoto ||
                      uploading ||
                      loading
                    }
                    style={{
                      color: avatarUrl
                        ? "#d71920"
                        : "#a0a6b3",
                      borderColor: "#f2caca",
                      background: avatarUrl
                        ? "#fff5f5"
                        : "#f5f5f5",
                      cursor: avatarUrl
                        ? "pointer"
                        : "not-allowed",
                      opacity: 1,
                    }}
                  >
                    <TrashIcon />
                    {deletingPhoto
                      ? "Menghapus..."
                      : "Hapus Foto"}
                  </button>
                </div>
              </div>

              <div
                className={styles.profileDescription}
                style={{
                  alignSelf: "flex-start",
                  marginTop: "4px",
                }}
              >
                <strong
                  style={{
                    fontSize: "24px",
                    fontWeight: 700,
                    lineHeight: 1.3,
                    color: "#263b65",
                  }}
                >
                  {name || "Profil Administrator"}
                </strong>

                <span
                  style={{
                    display: "block",
                    marginTop: "0px",
                    fontSize: "14px",
                    lineHeight: 1.3,
                    color: "#718096",
                  }}
                >
                  {email}
                </span>
              </div>
            </div>

            <div className={styles.formGrid}>
              <div className={styles.field}>
                <label htmlFor="name">
                  Nama Lengkap <span>*</span>
                </label>

                <div className={styles.inputWrap}>
                  <UserIcon />

                  <input
                    id="name"
                    type="text"
                    value={name}
                    onChange={(event) =>
                      setName(event.target.value)
                    }
                    placeholder="Masukkan nama lengkap"
                    disabled={loading}
                  />
                </div>
              </div>

              <div className={styles.field}>
                <label htmlFor="role">Peran</label>

                <div
                  className={`${styles.inputWrap} ${styles.disabledInput}`}
                >
                  <UserIcon />

                  <input
                    id="role"
                    type="text"
                    value={role}
                    readOnly
                    disabled
                  />
                </div>
              </div>
            </div>
          </section>

          <div className={styles.formActions}>
            <button
              type="button"
              className={styles.cancelButton}
              disabled={saving || loading}
              onClick={() => window.location.reload()}
            >
              Batal
            </button>

            <button
              type="submit"
              className={styles.saveButton}
              disabled={saving || loading}
            >
              <SaveIcon />
              {saving
                ? "Menyimpan..."
                : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      </div>

      {/* MODAL KONFIRMASI HAPUS FOTO */}

      {showDeleteModal && (
        <div
          onClick={() => {
            if (!deletingPhoto) {
              setShowDeleteModal(false);
            }
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            background: "rgba(15, 23, 42, 0.45)",
            backdropFilter: "blur(2px)",
          }}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "390px",
              padding: "26px",
              borderRadius: "16px",
              background: "#ffffff",
              boxShadow: "0 15px 45px rgba(0,0,0,0.18)",
            }}
          >
            <div
              style={{
                width: "48px",
                height: "48px",
                margin: "0 auto",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: "50%",
                background: "#fff0f0",
                color: "#d71920",
              }}
            >
              <TrashIcon />
            </div>

            <h3
              style={{
                margin: "17px 0 8px",
                textAlign: "center",
                fontSize: "18px",
                fontWeight: 700,
                color: "#263b65",
              }}
            >
              Hapus Foto Profil?
            </h3>

            <p
              style={{
                margin: 0,
                textAlign: "center",
                fontSize: "13px",
                lineHeight: 1.6,
                color: "#718096",
              }}
            >
              Apakah kamu yakin ingin menghapus foto profil?
              Foto yang dihapus tidak akan ditampilkan lagi
              pada profil dan Sidebar.
            </p>

            <div
              style={{
                display: "flex",
                gap: "10px",
                marginTop: "24px",
              }}
            >
              <button
                type="button"
                disabled={deletingPhoto}
                onClick={() =>
                  setShowDeleteModal(false)
                }
                style={{
                  flex: 1,
                  padding: "11px",
                  border: "1px solid #dce2ec",
                  borderRadius: "9px",
                  background: "#ffffff",
                  color: "#526078",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Batal
              </button>

              <button
                type="button"
                disabled={deletingPhoto}
                onClick={handleDeletePhoto}
                style={{
                  flex: 1,
                  padding: "11px",
                  border: "1px solid #d71920",
                  borderRadius: "9px",
                  background: "#d71920",
                  color: "#ffffff",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: "pointer",
                  opacity: deletingPhoto ? 0.7 : 1,
                }}
              >
                {deletingPhoto
                  ? "Menghapus..."
                  : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}