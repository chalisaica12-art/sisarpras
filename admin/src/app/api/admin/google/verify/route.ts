import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(request: NextRequest) {
  const finish = (
    body: Record<string, unknown>,
    status = 200
  ) => {
    const response = NextResponse.json(body, { status });

    response.cookies.set("sisarpras_admin_google_flow", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });

    return response;
  };

  try {
    // Pastikan proses dimulai dari halaman Login Admin.
    const flow = request.cookies.get(
      "sisarpras_admin_google_flow"
    )?.value;

    if (flow !== "1") {
      return finish({
        message: "Proses Login Admin tidak valid. Silakan ulangi.",
      }, 403);
    }

    const authorization = request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return finish({
        message: "Sesi autentikasi tidak ditemukan.",
      }, 401);
    }

    const token = authorization.substring(7);

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // Verifikasi token pengguna.
    const {
      data: { user },
      error: userError,
    } = await supabaseAdmin.auth.getUser(token);

    if (userError || !user) {
      return finish({
        message: "Autentikasi Google gagal diverifikasi.",
      }, 401);
    }

    // Pastikan akun menggunakan Google.
    const providers = user.app_metadata?.providers || [];
    const provider = user.app_metadata?.provider;

    if (
      provider !== "google" &&
      !providers.includes("google")
    ) {
      return finish({
        message: "Akun ini tidak menggunakan Login Google.",
      }, 403);
    }

    // Ambil profil akun.
    const {
      data: profile,
      error: profileError,
    } = await supabaseAdmin
      .from("profiles")
      .select("id, role")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      console.error("Google profile:", profileError);

      return finish({
        message: "Data profil gagal diperiksa.",
      }, 500);
    }

    if (!profile) {
      return finish({
        message: "Profil akun belum berhasil dibuat. Silakan coba lagi.",
      }, 409);
    }

    const role = String(profile.role || "")
      .trim()
      .toLowerCase();

    // Admin yang sudah terdaftar boleh langsung masuk.
    if (role === "admin") {
      return finish({
        success: true,
        status: "admin",
      });
    }

    // Akun User lama tidak boleh berubah menjadi Admin.
    if (role === "user") {
      const createdAt = new Date(user.created_at).getTime();
      const age = Date.now() - createdAt;

      // Hanya akun Google yang baru dibuat dalam alur ini
      // yang boleh mendapatkan role admin.
      const isNewGoogleAccount =
        age >= 0 && age <= 5 * 60 * 1000;

      if (!isNewGoogleAccount) {
        return finish({
          status: "taken",
          message: "Akun sudah digunakan sebagai User.",
        }, 409);
      }

      // Ubah role hanya untuk akun Google yang baru dibuat.
      const {
        data: updatedProfile,
        error: updateError,
      } = await supabaseAdmin
        .from("profiles")
        .update({ role: "admin" })
        .eq("id", user.id)
        .eq("role", "user")
        .select("id")
        .maybeSingle();

      if (updateError) {
        console.error("Promosi Google Admin:", updateError);

        return finish({
          message: "Role Administrator gagal dibuat.",
        }, 500);
      }

      if (!updatedProfile) {
        return finish({
          message: "Role akun berubah atau gagal diperbarui. Silakan login kembali.",
        }, 409);
      }

      return finish({
        success: true,
        status: "admin",
        message: "Akun Administrator berhasil dibuat.",
      });
    }

    return finish({
      message: "Role akun tidak dikenali.",
    }, 403);

  } catch (error) {
    console.error("Google Admin Verify:", error);

    return finish({
      message: "Terjadi kesalahan saat memverifikasi akun Google.",
    }, 500);
  }
}