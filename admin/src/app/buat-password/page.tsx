
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function BuatPasswordPage() {
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function checkAccount() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session?.user) {
          router.replace("/login");
          return;
        }

        const { data: profile, error } = await supabase
          .from("profiles")
          .select("role, password_set")
          .eq("id", session.user.id)
          .maybeSingle();

        if (error || !profile || profile.role !== "admin") {
          await supabase.auth.signOut();
          router.replace("/login");
          return;
        }

        if (profile.password_set) {
          router.replace("/dashboard");
          return;
        }
      } catch (error) {
        console.error("Pemeriksaan akun:", error);

        if (active) {
          setMessage("Gagal memeriksa akun. Silakan coba lagi.");
        }
      } finally {
        if (active) setChecking(false);
      }
    }

    checkAccount();

    return () => {
      active = false;
    };
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    setMessage("");

    if (password.length < 8) {
      setMessage("Password minimal 8 karakter.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Konfirmasi password tidak sama.");
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.auth.updateUser({
        password,
      });

      if (error || !data.user) {
        throw new Error(error?.message || "Password gagal disimpan.");
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();

      const token = session?.access_token;

      if (!token) {
        throw new Error("Sesi login tidak ditemukan.");
      }

      const response = await fetch("/api/admin/password/complete", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Status password gagal diperbarui."
        );
      }

      setMessage("Password berhasil dibuat. Mengalihkan...");

      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      console.error("Buat password:", error);

      setMessage(
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan. Silakan coba lagi."
      );
    } finally {
      setLoading(false);
    }
  }

  if (checking) {
    return (
      <main style={containerStyle}>
        <p style={{ color: "#30364b" }}>Memeriksa akun...</p>
      </main>
    );
  }

  return (
    <main style={containerStyle}>
      <section style={cardStyle}>
        <h1
          style={{
            color: "#202f70",
            marginBottom: 10,
            fontSize: 24,
            fontWeight: 600,
          }}
        >
          Buat Password Admin
        </h1>

        <p
  style={{
    color: "#626879",
    lineHeight: 1.6,
    fontSize: 13,
  }}
>
          Buat password SISARPRAS agar kamu juga bisa masuk
          menggunakan email dan password.
        </p>

        <form onSubmit={handleSubmit}>
          <label style={labelStyle}>Password Baru</label>

          <input
            className="password-input"
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimal 8 karakter"
            required
            minLength={8}
            autoComplete="new-password"
            style={inputStyle}
          />

          <label style={labelStyle}>Konfirmasi Password</label>

          <input
            className="password-input"
            type={showPassword ? "text" : "password"}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Ulangi password"
            required
            minLength={8}
            autoComplete="new-password"
            style={inputStyle}
          />

          <label style={checkboxLabelStyle}>
            <input
              type="checkbox"
              checked={showPassword}
              onChange={(e) => setShowPassword(e.target.checked)}
            />
            Tampilkan password
          </label>

          {message && (
            <p
              style={{
                color: message.includes("berhasil")
                  ? "#246644"
                  : "#b42332",
                fontSize: 14,
                lineHeight: 1.5,
                marginTop: 14,
              }}
            >
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              ...buttonStyle,
              opacity: loading ? 0.7 : 1,
              cursor: loading ? "not-allowed" : "pointer",
            }}
          >
            {loading ? "Menyimpan..." : "Simpan Password"}
          </button>
        </form>
      </section>

      <style jsx>{`
        .password-input {
          color: #30364b !important;
          background-color: #ffffff !important;
          -webkit-text-fill-color: #30364b !important;
        }

        .password-input::placeholder {
          color: #9ca3af !important;
          opacity: 1 !important;
          -webkit-text-fill-color: #9ca3af !important;
        }
      `}</style>
    </main>
  );
}


const containerStyle = {
  minHeight: "100vh",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 16,
  background: "#f6f7fc",
  fontFamily: "Arial, sans-serif",
};

const cardStyle = {
  width: "100%",
  maxWidth: 480,
  padding: 28,
  background: "#fff",
  borderRadius: 16,
  boxShadow: "0 12px 30px rgba(25,35,70,0.10)",
};

const labelStyle = {
  display: "block",
  marginTop: 18,
  marginBottom: 8,
  color: "#30364b",
  fontWeight: 600,
  fontSize: 14,
};

const inputStyle = {
  width: "100%",
  boxSizing: "border-box" as const,
  padding: "13px 14px",
  border: "1px solid #d8dce8",
  borderRadius: 9,
  fontSize: 14,
  outline: "none",
};

const checkboxLabelStyle = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  color: "#626879",
  fontSize: 14,
  marginTop: 12,
  cursor: "pointer",
};

const buttonStyle = {
  width: "100%",
  marginTop: 24,
  padding: 14,
  border: 0,
  borderRadius: 9,
  background: "#222f6d",
  color: "#fff",
  fontSize: 15,
  fontWeight: 600,
};

