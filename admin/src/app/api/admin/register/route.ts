
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(request: Request) {
  let supabaseAdmin: any = null;
  let newUserId: string | null = null;

  try {
    const body = await request.json();

    const email = String(body.email || "")
      .trim()
      .toLowerCase();

    const password = String(body.password || "");

    if (!email || !password) {
      return NextResponse.json(
        { message: "Email dan password wajib diisi." },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { message: "Format email tidak valid." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { message: "Password minimal 6 karakter." },
        { status: 400 }
      );
    }

    const supabaseUrl =
      process.env.NEXT_PUBLIC_SUPABASE_URL;

    const serviceKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceKey) {
      throw new Error(
        "Konfigurasi Supabase belum lengkap."
      );
    }

    supabaseAdmin = createClient(
      supabaseUrl,
      serviceKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // 1. Buat akun baru di Supabase Authentication.
    const { data, error } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });

    // Email sudah terdaftar.
    if (error) {
      const message = error.message.toLowerCase();

      if (
        message.includes("already") ||
        message.includes("registered") ||
        message.includes("exists")
      ) {
        return NextResponse.json(
          {
            message:
              "Akun sudah terdaftar. Jika akun tersebut User, gunakan akun lain.",
          },
          { status: 409 }
        );
      }

      console.error("Create Admin User:", error);

      return NextResponse.json(
        {
          message: "Akun Administrator gagal dibuat.",
        },
        { status: 400 }
      );
    }

    if (!data.user) {
      throw new Error(
        "Data akun baru tidak ditemukan."
      );
    }

    newUserId = data.user.id;

    // 2. Buat nama otomatis dari email.
    const nama = email
      .split("@")[0]
      .replace(/[._-]+/g, " ")
      .replace(/\b\w/g, (huruf) =>
        huruf.toUpperCase()
      );

    // 3. Buat profil Administrator di database.
    const { error: profileError } =
      await supabaseAdmin
        .from("profiles")
        .upsert(
          {
            id: newUserId,
            nama: nama,
            email: email,
            role: "admin",
          },
          {
            onConflict: "id",
          }
        );

    if (profileError) {
      throw profileError;
    }

    // 4. Berhasil.
    return NextResponse.json(
      {
        status: "created",
        message:
          "Akun Administrator berhasil dibuat.",
      },
      { status: 201 }
    );

  } catch (error) {
    console.error("Admin Register Error:", error);

    // 5. Hapus akun Auth jika pembuatan profil gagal.
    if (supabaseAdmin && newUserId) {
      const { error: deleteError } =
        await supabaseAdmin.auth.admin.deleteUser(
          newUserId
        );

      if (deleteError) {
        console.error(
          "Rollback Admin User:",
          deleteError
        );
      }
    }

    return NextResponse.json(
      {
        message:
          "Terjadi kesalahan saat membuat akun Administrator.",
      },
      { status: 500 }
    );
  }
}
