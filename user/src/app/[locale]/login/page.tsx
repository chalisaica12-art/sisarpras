"use client";
import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import styles from "./page.module.css";
function MailIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  );
}
function LockIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="5" y="10" width="14" height="10" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </svg>
  );
}
function EyeIcon({ open }: { open: boolean }) {
  if (open) {
    return (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
        <circle cx="12" cy="12" r="2.5" />
      </svg>
    );
  }
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 3l18 18" />
      <path d="M10.6 6.2A9.8 9.8 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-3.2 3.9" />
      <path d="M6.7 6.7C3.7 8.4 2.5 12 2.5 12s3.5 6 9.5 6a9.8 9.8 0 0 0 2.1-.2" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </svg>
  );
}
function ErrorIcon() {
  return <span className={styles.errorIcon}>!</span>;
}
export default function LoginPage() {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("Login");
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<{
    email?: string;
    password?: string;
  }>({});
  const hasLoadedRegisterData = useRef(false);
  useEffect(() => {
    if (hasLoadedRegisterData.current) return;
    hasLoadedRegisterData.current = true;
    try {
      const savedData = sessionStorage.getItem("sisarpras-register-login");
      if (!savedData) return;
      sessionStorage.removeItem("sisarpras-register-login");
      const parsedData = JSON.parse(savedData);
      setEmail(typeof parsedData.email === "string" ? parsedData.email : "");
      setPassword(typeof parsedData.password === "string" ? parsedData.password : "");
    } catch (error) {
      console.error("Gagal membaca data Register:", error);
      sessionStorage.removeItem("sisarpras-register-login");
    }
  }, []);
  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    const newErrors: {
      email?: string;
      password?: string;
    } = {};
    /* =========================
       VALIDASI EMAIL
    ========================= */
    if (!email.trim()) {
      newErrors.email = t("emailRequired");
    } else if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      newErrors.email = t("invalidEmail");
    }
    /* =========================
       VALIDASI PASSWORD
    ========================= */
    if (!password.trim()) {
      newErrors.password = t("passwordRequired");
    }
    setErrors(newErrors);
    /* Jangan lanjut kalau ada error */
    if (Object.keys(newErrors).length > 0) {
      return;
    }
    /* =========================
       LOGIN SUPABASE
    ========================= */
    try {
      setIsLoading(true);
      const { error } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
      if (error) {
        console.error("Login error:", error);
        setErrors({
          password: "Email atau password salah.",
        });
        return;
      }
      /* =========================
         LOGIN BERHASIL
      ========================= */
      sessionStorage.removeItem("sisarpras-register-login");
      setEmail("");
      setPassword("");
      router.push(`/${locale}`);
      router.refresh();
    } catch (error) {
      console.error("Login error:", error);
      setErrors({
        password: "Terjadi kesalahan saat login.",
      });
    } finally {
      setIsLoading(false);
    }
  };
  return (
    <main className={styles.loginPage}>
      <div className={styles.loginCard}>
        {/* FOTO SEKOLAH */}
        <div className={styles.loginImage}>
          <img
            src="/school-login.jpeg"
            alt={t("schoolImageAlt")}
          />
        </div>
        {/* FORM LOGIN */}
        <div className={styles.loginForm}>
          <div className={styles.loginHeading}>
            <h1>{t("title")}</h1>
            <p>{t("subtitle")}</p>
          </div>
          <form onSubmit={handleSubmit} autoComplete="off">
            {/* =========================
                EMAIL
            ========================= */}
            <div className={styles.formGroup}>
              <label htmlFor="email">
                {t("email")}
              </label>
              <div
                className={`${styles.inputWrapper} ${
                  errors.email
                    ? styles.inputError
                    : ""
                }`}
              >
                <MailIcon />
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="off"
                  placeholder={t(
                    "emailPlaceholder"
                  )}
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (errors.email) {
                      setErrors((prev) => ({
                        ...prev,
                        email: undefined,
                      }));
                    }
                  }}
                />
              </div>
              {errors.email && (
                <div
                  className={
                    styles.errorMessage
                  }
                >
                  <ErrorIcon />
                  <span>
                    {errors.email}
                  </span>
                </div>
              )}
            </div>
            {/* =========================
                PASSWORD
            ========================= */}
            <div
              className={`${styles.formGroup} ${styles.passwordGroup}`}
            >
              <div
                className={
                  styles.passwordLabel
                }
              >
                <label htmlFor="password">
                  {t("password")}
                </label>
              </div>
              <div
                className={`${styles.inputWrapper} ${
                  errors.password
                    ? styles.inputError
                    : ""
                }`}
              >
                <LockIcon />
                <input
                  id="password"
                  name="password"
                  autoComplete="new-password"
                  type={
                    showPassword
                      ? "text"
                      : "password"
                  }
                  placeholder={t(
                    "passwordPlaceholder"
                  )}
                  value={password}
                  onChange={(event) => {
                    setPassword(
                      event.target.value
                    );
                    if (errors.password) {
                      setErrors((prev) => ({
                        ...prev,
                        password: undefined,
                      }));
                    }
                  }}
                />
                <button
                  type="button"
                  className={
                    styles.eyeButton
                  }
                  onClick={() =>
                    setShowPassword(
                      !showPassword
                    )
                  }
                  aria-label={
                    showPassword
                      ? t("hidePassword")
                      : t("showPassword")
                  }
                >
                  <EyeIcon
                    open={showPassword}
                  />
                </button>
              </div>
              {errors.password && (
                <div
                  className={
                    styles.errorMessage
                  }
                >
                  <ErrorIcon />
                  <span>
                    {errors.password}
                  </span>
                </div>
              )}
            </div>
            {/* =========================
                LOGIN BUTTON
            ========================= */}
            <button
              type="submit"
              className={styles.loginButton}
              style={{ marginTop: "24px" }}
              disabled={isLoading}
            >
              {isLoading
                ? "Memproses..."
                : t("loginButton")}
            </button>
            {/* =========================
                REGISTER
            ========================= */}
            <div
              className={styles.registerText}
            >
              <span>
                {t("noAccount")}
              </span>
              <a
                href={`/${locale}/register`}
              >
                {t("registerButton")}
              </a>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}