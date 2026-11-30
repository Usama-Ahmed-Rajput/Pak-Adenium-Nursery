import { NextRequest, NextResponse } from "next/server";
import { getAdminSession, setAdminSessionCookie } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/server";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    user: {
      email: session.email,
      name: session.name,
      role: session.role,
      lastLogin: new Date().toISOString(),
    },
  });
}

export async function PUT(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { name } = await req.json();
    const cleanName = typeof name === "string" ? name.trim() : "";
    if (!cleanName || cleanName.length < 2) {
      return NextResponse.json(
        { error: "Administrator name is required (minimum 2 characters)" },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const { error } = await supabaseAdmin
      .from("site_settings")
      .upsert(
        { key: "admin_profile", value: { name: cleanName }, updated_at: now },
        { onConflict: "key" }
      );

    if (error) {
      console.error("Profile DB persistence error:", error);
      return NextResponse.json({ error: "Failed to persist profile changes" }, { status: 500 });
    }

    const updatedUser = {
      email: session.email,
      name: cleanName,
      role: session.role,
    };
    await setAdminSessionCookie(updatedUser);

    return NextResponse.json({
      success: true,
      user: updatedUser,
      message: "Administrator profile details updated successfully",
    });
  } catch (error) {
    console.error("Profile update error:", error);
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}

