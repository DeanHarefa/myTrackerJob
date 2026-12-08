import bcrypt from "bcryptjs";
import User from "@/server/models/user_temp";
import { connectToDatabase } from "@/server/db";
import { errorResponse } from "@/server/auth";

export async function POST(request) {
  try {
    const { email, password } = await request.json();
    await connectToDatabase();

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return Response.json({ message: "User already exists" }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({ email, password: hashedPassword });
    await user.save();

    return Response.json({ message: "User registered successfully" });
  } catch (error) {
    return errorResponse(error, "message");
  }
}
