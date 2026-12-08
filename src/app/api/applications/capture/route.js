import Application from "@/server/models/Application";
import { authenticateRequest, errorResponse } from "@/server/auth";
import { connectToDatabase } from "@/server/db";

export async function POST(request) {
  const auth = authenticateRequest(request);
  if (auth.response) return auth.response;

  try {
    const { company, position, link, applicationSource, startDate } =
      await request.json();

    if (!company || !position || !link) {
      return Response.json(
        { msg: "Company, position, and link are required" },
        { status: 400 }
      );
    }

    const appliedAt = startDate ? new Date(startDate) : new Date();
    if (Number.isNaN(appliedAt.getTime())) {
      return Response.json({ msg: "Invalid application date" }, { status: 400 });
    }

    await connectToDatabase();
    const existing = await Application.findOne({ userId: auth.user.id, link });
    if (existing) {
      return Response.json({ application: existing, duplicate: true });
    }

    const application = new Application({
      company,
      position,
      link,
      applicationSource,
      startDate: appliedAt,
      status: "Sedang diproses",
      statusUpdatedAt: null,
      userId: auth.user.id,
    });
    await application.save();
    return Response.json(
      { application, duplicate: false },
      { status: 201 }
    );
  } catch (error) {
    return errorResponse(error);
  }
}
