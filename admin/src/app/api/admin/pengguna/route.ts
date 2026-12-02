import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) throw new Error("Konfigurasi Supabase server belum lengkap.");
  return createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

async function authorize(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) return { error: "Sesi login tidak ditemukan.", status: 401 as const };

  const admin = getAdminClient();
  const { data: authData, error: authError } = await admin.auth.getUser(token);
  if (authError || !authData.user) return { error: "Sesi login tidak valid.", status: 401 as const };

  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .maybeSingle();

  if (profileError) return { error: profileError.message, status: 500 as const };
  const role = String(profile?.role ?? "").toLowerCase();
  if (role !== "admin" && role !== "administrator") {
    return { error: "Hanya Administrator yang dapat mengelola pengguna.", status: 403 as const };
  }

  return { admin, actorId: authData.user.id };
}

export async function POST(request: NextRequest) {
  try {
    const access = await authorize(request);
    if ("error" in access) return NextResponse.json({ error: access.error }, { status: access.status });

    const body = await request.json();
    const nama = String(body.nama ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");

    if (!nama || !email || password.length < 8) {
      return NextResponse.json({ error: "Nama, email, dan kata sandi minimal 8 karakter wajib diisi." }, { status: 400 });
    }

    const { data: created, error: createError } = await access.admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { nama, role: "user" },
    });

    if (createError || !created.user) {
      return NextResponse.json({ error: createError?.message || "Gagal membuat akun Authentication." }, { status: 400 });
    }

    const { error: profileError } = await access.admin.from("profiles").upsert({
      id: created.user.id,
      nama,
      email,
      role: "user",
    }, { onConflict: "id" });

    if (profileError) {
      await access.admin.auth.admin.deleteUser(created.user.id);
      return NextResponse.json({ error: `Akun gagal disimpan ke profiles: ${profileError.message}` }, { status: 500 });
    }

    return NextResponse.json({ success: true, userId: created.user.id });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Terjadi kesalahan pada server.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const access = await authorize(request);
    if ("error" in access) return NextResponse.json({ error: access.error }, { status: access.status });

    const body = await request.json();
    const userId = String(body.userId ?? "");
    if (!userId) return NextResponse.json({ error: "ID pengguna tidak ditemukan." }, { status: 400 });
    if (userId === access.actorId) {
      return NextResponse.json({ error: "Akun Administrator yang sedang digunakan tidak dapat dihapus." }, { status: 400 });
    }

    const { data: target, error: targetError } = await access.admin
      .from("profiles")
      .select("id,role")
      .eq("id", userId)
      .maybeSingle();

    if (targetError) return NextResponse.json({ error: targetError.message }, { status: 500 });
    if (!target) return NextResponse.json({ error: "Data pengguna tidak ditemukan." }, { status: 404 });

    const { error: deleteAuthError } = await access.admin.auth.admin.deleteUser(userId);
    if (deleteAuthError) {
      return NextResponse.json({ error: `Gagal menghapus akun Authentication: ${deleteAuthError.message}` }, { status: 400 });
    }

    // Bersihkan profil bila tabel tidak menggunakan ON DELETE CASCADE.
    const { error: deleteProfileError } = await access.admin.from("profiles").delete().eq("id", userId);
    if (deleteProfileError) {
      return NextResponse.json({ error: `Akun Auth sudah dihapus, tetapi profil perlu dibersihkan: ${deleteProfileError.message}` }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Terjadi kesalahan pada server.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
