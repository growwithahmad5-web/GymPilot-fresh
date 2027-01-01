
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(request: Request) {
  try {
    const { gymId, fullName } = await request.json();

    if (
      typeof gymId !== "string" ||
      !/^[0-9]{8}$/.test(gymId) ||
      typeof fullName !== "string" ||
      !fullName.trim() ||
      fullName.trim().length > 100
    ) {
      return NextResponse.json(
        { error: "Please enter a valid gym and name." },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl) {
      return NextResponse.json(
        { error: "Missing NEXT_PUBLIC_SUPABASE_URL" },
        { status: 500 }
      );
    }

    if (!serviceKey) {
      return NextResponse.json(
        { error: "Missing SUPABASE_SERVICE_ROLE_KEY" },
        { status: 500 }
      );
    }

    const supabase = createClient(supabaseUrl, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data: gym, error: gymError } = await supabase
      .from("gyms")
      .select("id")
      .eq("gym_code", gymId)
      .maybeSingle();

    if (gymError) throw gymError;
    if (!gym) {
      return NextResponse.json(
        { error: "Invalid Gym ID. Please check the 8-digit code." },
        { status: 404 }
      );
    }

    const { data: gymMembers, error: memberError } = await supabase
      .from("members")
      .select("id,full_name")
      .eq("gym_id", gym.id);

    if (memberError) {
      console.error("Member lookup error:", memberError);
      throw memberError;
    }

    // Match names without case or extra-space differences.
    const normalizedName = fullName.trim().replace(/\s+/g, " ").toLocaleLowerCase();
    const matches = (gymMembers || []).filter(
      (member) =>
        member.full_name?.trim().replace(/\s+/g, " ").toLocaleLowerCase() === normalizedName
    );

    if (matches.length === 0) {
      return NextResponse.json(
        { error: "Member not found in this gym. Check that this QR belongs to the same gym and enter the member name as saved in the Members section." },
        { status: 404 }
      );
    }

    if (matches.length > 1) {
      return NextResponse.json(
        { error: "Two members have the same name. Ask the gym owner to add a unique name or use manual attendance." },
        { status: 409 }
      );
    }

    const dateParts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Karachi",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());

    const parts = Object.fromEntries(
      dateParts.map((part) => [part.type, part.value])
    );

    const today = `${parts.year}-${parts.month}-${parts.day}`;

    const { data: existing, error: existingError } = await supabase
      .from("attendance")
      .select("id")
      .eq("gym_id", gym.id)
      .eq("member_id", matches[0].id)
      .eq("attendance_date", today)
      .limit(1);

    if (existingError) {
      console.error("Attendance lookup error:", existingError);
      throw existingError;
    }

    if (existing && existing.length > 0) {
      return NextResponse.json(
        { error: "You have already checked in today." },
        { status: 409 }
      );
    }

    const { error: insertError } = await supabase
      .from("attendance")
      .insert({
        gym_id: gym.id,
        member_id: matches[0].id,
        attendance_date: today,
        check_in_time: new Date().toISOString(),
        method: "qr",
        notes: null,
      });

    if (insertError) {
      if (insertError.code === "23505") {
        return NextResponse.json(
          { error: "You have already checked in today." },
          { status: 409 }
        );
      }
      console.error("Attendance insert error:", insertError);
      throw insertError;
    }

    return NextResponse.json({
      success: true,
      message: "Attendance submitted successfully!",
    });
  } catch (error) {
    console.error("QR check-in error:", error);

    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
