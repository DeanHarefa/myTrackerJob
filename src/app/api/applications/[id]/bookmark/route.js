import Application from "@/server/models/Application";
import { authenticateRequest, errorResponse } from "@/server/auth";
import { connectToDatabase } from "@/server/db";

export async function PUT(request, { params }) {
  const auth = authenticateRequest(request);
  if (auth.response) return auth.response;

  try {
    await connectToDatabase();
    const { id } = await params;
    const application = await Application.findOne({
      _id: id,
      userId: auth.user.id,
    });
    if (!application) {
      return Response.json({ msg: "Application not found" }, { status: 404 });
    }

    application.bookmarked = !application.bookmarked;
    await application.save();
    return Response.json(application);
  } catch (error) {
    return errorResponse(error);
  }
}
