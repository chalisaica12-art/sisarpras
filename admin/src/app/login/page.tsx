
"use client";

import {
  useState,
  useEffect,
  useCallback,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import styles from "./page.module.css";

function MailIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="10" width="14" height="10" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

function EyeIcon({ open }: { open: boolean }) {
  return open ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round">
      <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
      <circle cx="12" cy="12" r="2.5" />
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 3l18 18" />
      <path d="M10.6 6.2A9.8 9.8 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-3.2 3.9" />
      <path d="M6.7 6.7C3.7 8.4 2.5 12 2.5 12s3.5 6 9.5 6a9.8 9.8 0 0 0 2.1-.2" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M21.6 12.23c0-.71-.06-1.4-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-1.99 3.02v2.51h3.22c1.89-1.74 2.99-4.3 2.99-7.36Z" />
      <path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.61-2.41l-3.22-2.51c-.9.6-2.05.96-3.39.96-2.61 0-4.83-1.76-5.62-4.13H3.05A10 10 0 0 0 12 22Z" />
      <path fill="#FBBC05" d="M6.38 13.91A6 6 0 0 1 6.06 12c0-.66.11-1.3.32-1.91V7.5H3.05A10 10 0 0 0 2 12c0 1.61.39 3.13 1.05 4.5l3.33-2.59Z" />
      <path fill="#EA4335" d="M12 5.96c1.47 0 2.79.51 3.83 1.51l2.87-2.87C16.95 2.97 14.7 2.4 12 2.4 7.24 2.4 4.09 4.46 2.87 7.49L6.27 10.15C7.07 7.73 9.33 5.96 12 5.96Z" />
    </svg>
  );
}

type NotificationType = "success" | "error";

export default function AdminLoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [notification, setNotification] = useState("");
  const [notificationType, setNotificationType] =
    useState<NotificationType>("error");

  const [errors, setErrors] = useState<{
    email?: string;
    password?: string;
  }>({});

  const closeNotification = useCallback(() => {
    setNotification("");
  }, []);

  function showMessage(
    message: string,
    type: NotificationType = "error"
  ) {
    setNotificationType(type);
    setNotification(message);
  }

  useEffect(() => {
    if (!notification) return;

    const timer = setTimeout(() => {
      setNotification("");
    }, 4000);

    return () => clearTimeout(timer);
  }, [notification]);

  // Verifikasi role akun melalui API Claim.
  async function claimAdmin(
    accessToken: string
  ): Promise<"admin" | "taken"> {
    const response = await fetch("/api/admin/claim", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    const result = await response.json();

    if (response.status === 409) {
      return "taken";
    }

    if (!response.ok) {
      throw new Error(
        result.message || "Role akun gagal diverifikasi."
      );
    }

    if (result.status !== "admin") {
      throw new Error("Akun bukan Administrator.");
    }

    return "admin";
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (isLoading) return;

    setNotification("");

    const newErrors: typeof errors = {};

    if (!email.trim()) {
      newErrors.email = "Email wajib diisi.";
    } else if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      newErrors.email = "Format email tidak valid.";
    }

    if (!password) {
      newErrors.password = "Password wajib diisi.";
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) return;

    setIsLoading(true);

    try {
      // 1. Coba login terlebih dahulu.
      const { data, error } =
        await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });

      // 2. Jika login berhasil, periksa role.
      if (!error && data.user && data.session) {
        const role = await claimAdmin(
          data.session.access_token
        );

        if (role === "taken") {
          await supabase.auth.signOut();

          showMessage(
            "Akun sudah digunakan sebagai User."
          );
          return;
        }

        showMessage(
          "Login Admin berhasil.",
          "success"
        );

        setTimeout(() => {
          router.replace("/dashboard");
          router.refresh();
        }, 700);

        return;
      }

      // Hanya invalid_credentials yang dilanjutkan
      // ke proses pendaftaran akun baru.
      if (
        error?.code !== "invalid_credentials" &&
        !error?.message?.toLowerCase().includes(
          "invalid login credentials"
        )
      ) {
        throw new Error(
          error?.message ||
          "Login gagal. Silakan coba lagi."
        );
      }

      // 4. Coba buat akun Administrator baru.
      const response = await fetch(
        "/api/admin/register",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: email.trim().toLowerCase(),
            password,
          }),
        }
      );

      const registerResult = await response.json();

      // Email sudah terdaftar tetapi password salah,
      // atau akun sudah ada.
      if (!response.ok) {
        if (response.status === 409) {
          showMessage("Email atau password salah.");
          return;
        }

        showMessage(
          registerResult.message ||
          "Akun tidak dapat didaftarkan."
        );

        return;
      }

      // 5. Login setelah akun baru berhasil dibuat.
      const {
        data: loginData,
        error: loginError,
      } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (
        loginError ||
        !loginData.user ||
        !loginData.session
      ) {
        console.error("Login akun baru:", loginError);

        throw new Error(
          loginError?.message ||
          "Akun berhasil dibuat, tetapi login gagal."
        );
      }

      // 6. Verifikasi role akun baru.
      const newRole = await claimAdmin(
        loginData.session.access_token
      );

      if (newRole !== "admin") {
        await supabase.auth.signOut();

        showMessage(
          "Akun belum memiliki akses Administrator."
        );
        return;
      }

      showMessage(
        "Akun Administrator berhasil dibuat.",
        "success"
      );

      setTimeout(() => {
        router.replace("/dashboard");
        router.refresh();
      }, 700);

    } catch (error) {
      console.error("Login Admin:", error);

      await supabase.auth.signOut();

      showMessage(
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan. Silakan coba lagi."
      );

    } finally {
      setIsLoading(false);
    }
  }

  // Google Login khusus halaman Admin.
  async function handleGoogleLogin() {
    if (isLoading) return;

    setIsLoading(true);
    setNotification("");

    try {
      // Tandai bahwa proses Google Login dimulai
      // dari halaman Admin.
      const startResponse = await fetch(
        "/api/admin/google/start",
        {
          method: "POST",
          credentials: "same-origin",
        }
      );

      if (!startResponse.ok) {
        const result = await startResponse.json().catch(() => ({}));

        throw new Error(
          result.message ||
          "Gagal memulai proses Login Google Admin."
        );
      }

      // Mulai OAuth Google.
      const { error } =
        await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo:
              `${window.location.origin}/auth/callback`,
            queryParams: {
              prompt: "select_account",
            },
          },
        });

      if (error) throw error;

    } catch (error) {
      console.error("Google Login:", error);

      showMessage(
        error instanceof Error
          ? error.message
          : "Login Google gagal dimulai. Silakan coba lagi."
      );

      setIsLoading(false);
    }
  }

  const isSuccess = notificationType === "success";

  return (
    <main className={styles.loginPage}>

      {/* NOTIFIKASI */}
      {notification && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: "fixed",
            top: "16px",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 99999,
            width: "max-content",
            maxWidth: "calc(100% - 30px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            padding: "10px 16px",
            background: isSuccess ? "#dcfce9" : "#fee2e2",
            border: `1px solid ${
              isSuccess ? "#9ae6bd" : "#fecaca"
            }`,
            borderRadius: "12px",
            boxShadow: "0 8px 20px rgba(25,35,70,0.12)",
          }}
        >
          <span
            style={{
              color: isSuccess ? "#246644" : "#b42332",
              fontSize: "13px",
              fontWeight: 600,
              lineHeight: 1.4,
              overflowWrap: "anywhere",
            }}
          >
            {notification}
          </span>

          <button
            type="button"
            onClick={closeNotification}
            aria-label="Tutup notifikasi"
            style={{
              flexShrink: 0,
              border: 0,
              background: "transparent",
              color: isSuccess ? "#246644" : "#b42332",
              fontSize: "18px",
              fontWeight: 700,
              cursor: "pointer",
              lineHeight: 1,
              padding: 0,
            }}
          >
            ×
          </button>
        </div>
      )}

      <section className={styles.loginCard}>
        <div className={styles.loginImage}>
          <img
            src="/school-login.jpeg"
            alt="Foto sekolah"
          />
        </div>

        <div className={styles.loginForm}>
          <header className={styles.loginHeading}>
            <h1>Selamat Datang</h1>
            <p>
              Masuk ke halaman dasbor Admin SISARPRAS.
            </p>
          </header>

          <form onSubmit={handleSubmit} noValidate>
            <div className={styles.formGroup}>
              <label htmlFor="email">Email</label>

              <div
                className={`${styles.inputWrapper} ${
                  errors.email ? styles.inputError : ""
                }`}
              >
                <MailIcon />

                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  placeholder="Masukkan email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setErrors((prev) => ({
                      ...prev,
                      email: undefined,
                    }));
                  }}
                />
              </div>

              {errors.email && (
                <p className={styles.errorMessage}>
                  <span className={styles.errorIcon}>!</span>
                  {errors.email}
                </p>
              )}
            </div>

            <div
              className={`${styles.formGroup} ${styles.passwordGroup}`}
            >
              <div className={styles.passwordLabel}>
                <label htmlFor="password">Password</label>
              </div>

              <div
                className={`${styles.inputWrapper} ${
                  errors.password ? styles.inputError : ""
                }`}
              >
                <LockIcon />

                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Masukkan password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setErrors((prev) => ({
                      ...prev,
                      password: undefined,
                    }));
                  }}
                />

                <button
                  type="button"
                  className={styles.eyeButton}
                  onClick={() =>
                    setShowPassword((prev) => !prev)
                  }
                  aria-label={
                    showPassword
                      ? "Sembunyikan password"
                      : "Lihat password"
                  }
                >
                  <EyeIcon open={showPassword} />
                </button>
              </div>

              {errors.password && (
                <p className={styles.errorMessage}>
                  <span className={styles.errorIcon}>!</span>
                  {errors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              className={styles.loginButton}
              disabled={isLoading}
            >
              {isLoading
                ? "Memeriksa akun..."
                : "Masuk"}
            </button>

            <div className={styles.divider}>
              <span />
              <p>atau</p>
              <span />
            </div>

            <button
              type="button"
              className={styles.googleButton}
              onClick={handleGoogleLogin}
              disabled={isLoading}
            >
              <GoogleIcon />
              <span>
                {isLoading
                  ? "Menghubungkan ke Google..."
                  : "Masuk dengan Google"}
              </span>
            </button>

            <p className={styles.securityNote}>
              Akses dashboard hanya diberikan kepada akun
              Admin SISARPRAS.
            </p>
          </form>
        </div>
      </section>
    </main>
  );
}
