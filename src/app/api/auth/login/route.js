import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "@/server/models/user_temp";
import { connectToDatabase } from "@/server/db";
import { errorResponse } from "@/server/auth";

export async function POST(request) {
  try {
    const { email, password } = await request.json();
    await connectToDatabase();

    const user = await User.findOne({ email });
    if (!user) {
      return Response.json({ message: "Invalid credentials" }, { status: 400 });
    }

    const passwordMatches = await bcrypt.compare(password, user.password);
    if (!passwordMatches) {
      return Response.json({ message: "Invalid credentials" }, { status: 400 });
    }

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });
    return Response.json({ token });
  } catch (error) {
    return errorResponse(error, "message");
  }
}
