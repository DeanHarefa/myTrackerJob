import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { errorResponse } from "@/server/auth";
import { getSupabaseAdmin } from "@/server/supabase";

export async function POST(request) {
  try {
    const { email, password } = await request.json();
    const supabase = getSupabaseAdmin();

    const { data: user, error } = await supabase
      .from("users")
      .select("id, email, password_hash")
      .eq("email", email)
      .maybeSingle();

    if (error) throw error;
    if (!user) {
      return Response.json({ message: "Invalid credentials" }, { status: 400 });
    }

    const passwordMatches = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatches) {
      return Response.json({ message: "Invalid credentials" }, { status: 400 });
    }

    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });
    return Response.json({ token });
  } catch (error) {
    return errorResponse(error, "message");
  }
}
