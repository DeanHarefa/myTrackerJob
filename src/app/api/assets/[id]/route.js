import Asset from "@/server/models/Asset";
import { authenticateRequest, errorResponse } from "@/server/auth";
import { connectToDatabase } from "@/server/db";

export async function PUT(request, { params }) {
  const auth = authenticateRequest(request);
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const { name } = await request.json();
    await connectToDatabase();
    const updated = await Asset.findOneAndUpdate(
      { _id: id, userId: auth.user.id },
      { name },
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
    const { id } = await params;
    await connectToDatabase();
    const deletedAsset = await Asset.findOneAndDelete({
      _id: id,
      userId: auth.user.id,
    });
    if (!deletedAsset) {
      return Response.json({ msg: "Asset not found" }, { status: 404 });
    }
    return Response.json({ msg: "Asset deleted" });
  } catch (error) {
    return errorResponse(error);
  }
}
