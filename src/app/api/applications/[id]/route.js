import Application from "@/server/models/Application";
import { authenticateRequest, errorResponse } from "@/server/auth";
import { connectToDatabase } from "@/server/db";

export async function GET(request, { params }) {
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
    return Response.json(application);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request, { params }) {
  const auth = authenticateRequest(request);
  if (auth.response) return auth.response;

  try {
    await connectToDatabase();
    const { id } = await params;
    const body = await request.json();
    const application = await Application.findOne({
      _id: id,
      userId: auth.user.id,
    });
    if (!application) {
      return Response.json({ msg: "Application not found" }, { status: 404 });
    }

    const editableFields = [
      "company",
      "position",
      "link",
      "applicationSource",
      "status",
      "bookmarked",
      "notes",
      "startDate",
      "statusUpdatedAt",
    ];
    const updates = Object.fromEntries(
      Object.entries(body).filter(([field]) => editableFields.includes(field))
    );
    if (
      Object.prototype.hasOwnProperty.call(body, "status") &&
      body.status &&
      body.status !== application.status
    ) {
      updates.statusUpdatedAt = new Date();
    }

    const updated = await Application.findOneAndUpdate(
      { _id: id, userId: auth.user.id },
      updates,
      { new: true }
    );
    return Response.json(updated);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request, { params }) {
  const auth = authenticateRequest(request);
  if (auth.response) return auth.response;

  try {
    await connectToDatabase();
    const { id } = await params;
    const deleted = await Application.findOneAndDelete({
      _id: id,
      userId: auth.user.id,
    });
    if (!deleted) {
      return Response.json({ msg: "Application not found" }, { status: 404 });
    }
    return Response.json({ msg: "Application deleted" });
  } catch (error) {
    return errorResponse(error);
  }
}
