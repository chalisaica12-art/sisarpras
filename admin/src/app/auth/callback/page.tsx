
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function GoogleCallbackPage() {
  const router = useRouter();
  const hasProcessed = useRef(false);
  const [message, setMessage] = useState(
    "Memverifikasi akun Google..."
  );

  useEffect(() => {
    if (hasProcessed.current) return;
    hasProcessed.current = true;

    async function handleCallback() {
      try {
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError || !session?.user) {
          throw new Error(
            "Sesi Google tidak ditemukan. Silakan login kembali."
          );
        }

        const response = await fetch(
          "/api/admin/google/verify",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${session.access_token}`,
            },
          }
        );

        const result = await response.json();

        if (
          response.status === 409 &&
          result.status === "taken"
        ) {
          await supabase.auth.signOut();

          setMessage(
            "Akun sudah digunakan sebagai User. Silakan gunakan halaman Login User."
          );
          return;
        }

        if (!response.ok || result.status !== "admin") {
          throw new Error(
            result.message ||
            "Akun gagal diverifikasi sebagai Administrator."
          );
        }

        // Periksa apakah Admin sudah membuat password.
        const { data: profile, error: profileError } =
          await supabase
            .from("profiles")
            .select("password_set")
            .eq("id", session.user.id)
            .maybeSingle();

        if (profileError || !profile) {
          throw new Error(
            "Status password Admin gagal diperiksa."
          );
        }

        if (!profile.password_set) {
          router.replace("/buat-password");
          return;
        }

        router.replace("/dashboard");
        router.refresh();

      } catch (error) {
        console.error("Google Admin Callback:", error);

        await supabase.auth.signOut();

        setMessage(
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan saat memverifikasi akun."
        );
      }
    }

    handleCallback();
  }, [router]);

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
        background: "#f6f7fc",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "420px",
          padding: "35px",
          background: "#fff",
          borderRadius: "14px",
          textAlign: "center",
          boxShadow: "0 12px 30px rgba(25,35,70,0.10)",
        }}
      >
        <h2
          style={{
            color: "#202f70",
            marginBottom: "14px",
          }}
        >
          Verifikasi Admin
        </h2>

        <p
          style={{
            color: "#626879",
            lineHeight: 1.7,
          }}
        >
          {message}
        </p>

        {message !== "Memverifikasi akun Google..." && (
          <button
            onClick={() => router.replace("/login")}
            style={{
              marginTop: "20px",
              padding: "12px 24px",
              background: "#222f6d",
              color: "#fff",
              border: 0,
              borderRadius: "8px",
              cursor: "pointer",
              fontWeight: 600,
            }}
          >
            Kembali ke Login Admin
          </button>
        )}
      </div>
    </main>
  );
}
