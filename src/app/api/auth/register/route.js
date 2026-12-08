import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import { errorResponse } from "@/server/auth";
import { getSupabaseAdmin } from "@/server/supabase";

export async function POST(request) {
  try {
    const { email, password } = await request.json();
    if (!email || !password) {
      return Response.json({ message: "Email and password are required" }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();

    const { data: existingUser, error: existingError } = await supabase
      .from("users")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    if (existingError) throw existingError;
    if (existingUser) {
      return Response.json({ message: "User already exists" }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const { error } = await supabase.from("users").insert({
      id: randomUUID(),
      email,
      password_hash: hashedPassword,
    });

    if (error) {
      if (error.code === "23505") {
        return Response.json({ message: "User already exists" }, { status: 400 });
      }
      throw error;
    }

    return Response.json({ message: "User registered successfully" });
  } catch (error) {
    return errorResponse(error, "message");
  }
}
