
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(request: NextRequest) {
  try {
    const authorization = request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        { message: "Sesi login tidak ditemukan." },
        { status: 401 }
      );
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

    const {
      data: { user },
      error: userError,
    } = await supabaseAdmin.auth.getUser(token);

    if (userError || !user) {
      return NextResponse.json(
        { message: "Sesi login tidak valid." },
        { status: 401 }
      );
    }

    const { data: profile, error: profileError } =
      await supabaseAdmin
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

    if (profileError || !profile || profile.role !== "admin") {
      return NextResponse.json(
        { message: "Akses hanya untuk Administrator." },
        { status: 403 }
      );
    }

    const { error: updateError } = await supabaseAdmin
      .from("profiles")
      .update({ password_set: true })
      .eq("id", user.id)
      .eq("role", "admin");

    if (updateError) {
      console.error("Update password_set:", updateError);

      return NextResponse.json(
        { message: "Status password gagal disimpan." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Password berhasil disimpan.",
    });

  } catch (error) {
    console.error("Password complete API:", error);

    return NextResponse.json(
      { message: "Terjadi kesalahan pada server." },
      { status: 500 }
    );
  }
}
