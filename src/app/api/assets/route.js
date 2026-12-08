import Asset from "@/server/models/Asset";
import { authenticateRequest, errorResponse } from "@/server/auth";
import { connectToDatabase } from "@/server/db";

export async function GET(request) {
  const auth = authenticateRequest(request);
  if (auth.response) return auth.response;

  try {
    await connectToDatabase();
    const assets = await Asset.find({ userId: auth.user.id }).sort({
      createdAt: 1,
    });
    return Response.json(assets);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request) {
  const auth = authenticateRequest(request);
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    await connectToDatabase();
    const asset = new Asset({ name: body.name, userId: auth.user.id });
    await asset.save();
    return Response.json(asset);
  } catch (error) {
    return errorResponse(error);
  }
}
