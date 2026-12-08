import Application from "@/server/models/Application";
import { authenticateRequest, errorResponse } from "@/server/auth";
import { connectToDatabase } from "@/server/db";

export async function GET(request) {
  const auth = authenticateRequest(request);
  if (auth.response) return auth.response;

  try {
    await connectToDatabase();
    const applications = await Application.find({ userId: auth.user.id }).sort({
      updatedAt: -1,
    });
    return Response.json(applications);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request) {
  const auth = authenticateRequest(request);
  if (auth.response) return auth.response;

  try {
    await connectToDatabase();
    const newApplication = new Application({
      ...(await request.json()),
      userId: auth.user.id,
      status: "Sedang diproses",
      statusUpdatedAt: null,
    });
    await newApplication.save();
    return Response.json(newApplication);
  } catch (error) {
    return errorResponse(error);
  }
}
