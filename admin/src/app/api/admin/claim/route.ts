import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(request: Request) {
  try {
    const token = request.headers
      .get("authorization")
      ?.replace(/^Bearer\s+/i, "")
      .trim();

    if (!token) {
      return NextResponse.json(
        { message: "Sesi tidak ditemukan." },
        { status: 401 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceKey) {
      throw new Error("Konfigurasi Supabase belum lengkap.");
    }

    const supabaseAdmin = createClient(
      supabaseUrl,
      serviceKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    const { data: userData, error: userError } =
      await supabaseAdmin.auth.getUser(token);

    if (userError || !userData.user) {
      return NextResponse.json(
        { message: "Sesi tidak valid." },
        { status: 401 }
      );
    }

    const { data: profile, error } = await supabaseAdmin
      .from("profiles")
      .select("role")
      .eq("id", userData.user.id)
      .maybeSingle();

    if (error) throw error;

    const role = String(profile?.role || "")
      .trim()
      .toLowerCase();

    if (role === "admin") {
      return NextResponse.json({ status: "admin" });
    }

    if (role === "user") {
      return NextResponse.json(
        {
          status: "taken",
          message: "Akun sudah digunakan sebagai User.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { message: "Role akun belum terdaftar." },
      { status: 403 }
    );

  } catch (error) {
    console.error("Admin Claim Error:", error);

    return NextResponse.json(
      { message: "Terjadi kesalahan saat memverifikasi akun." },
      { status: 500 }
    );
  }
}
