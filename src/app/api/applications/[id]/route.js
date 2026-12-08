import { authenticateRequest, errorResponse } from "@/server/auth";
import { getSupabaseAdmin } from "@/server/supabase";
import { mapApplication } from "@/server/mappers";

const selectColumns =
  "id, company, position, link, application_source, status, bookmarked, notes, start_date, status_updated_at, user_id, created_at, updated_at";

async function getOwnedApplication(supabase, id, userId) {
  const { data, error } = await supabase
    .from("applications")
    .select(selectColumns)
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function GET(request, { params }) {
  const auth = authenticateRequest(request);
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const supabase = getSupabaseAdmin();
    const application = await getOwnedApplication(supabase, id, auth.user.id);
    if (!application) {
      return Response.json({ msg: "Application not found" }, { status: 404 });
    }
    return Response.json(mapApplication(application));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request, { params }) {
  const auth = authenticateRequest(request);
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const body = await request.json();
    const supabase = getSupabaseAdmin();

    const application = await getOwnedApplication(supabase, id, auth.user.id);
    if (!application) {
      return Response.json({ msg: "Application not found" }, { status: 404 });
    }

    const updates = {};
    if (Object.prototype.hasOwnProperty.call(body, "company")) updates.company = body.company;
    if (Object.prototype.hasOwnProperty.call(body, "position")) updates.position = body.position;
    if (Object.prototype.hasOwnProperty.call(body, "link")) updates.link = body.link ?? "";
    if (Object.prototype.hasOwnProperty.call(body, "applicationSource"))
      updates.application_source = body.applicationSource ?? "Other";
    if (Object.prototype.hasOwnProperty.call(body, "status")) updates.status = body.status;
    if (Object.prototype.hasOwnProperty.call(body, "bookmarked"))
      updates.bookmarked = Boolean(body.bookmarked);
    if (Object.prototype.hasOwnProperty.call(body, "notes")) updates.notes = body.notes ?? "";
    if (Object.prototype.hasOwnProperty.call(body, "startDate"))
      updates.start_date = body.startDate || null;
    if (Object.prototype.hasOwnProperty.call(body, "statusUpdatedAt"))
      updates.status_updated_at = body.statusUpdatedAt || null;

    if (
      Object.prototype.hasOwnProperty.call(body, "status") &&
      body.status &&
      body.status !== application.status &&
      !Object.prototype.hasOwnProperty.call(body, "statusUpdatedAt")
    ) {
      updates.status_updated_at = new Date().toISOString();
    }

    const { data, error } = await supabase
      .from("applications")
      .update(updates)
      .eq("id", id)
      .eq("user_id", auth.user.id)
      .select(selectColumns)
      .single();

    if (error) throw error;
    return Response.json(mapApplication(data));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request, { params }) {
  const auth = authenticateRequest(request);
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("applications")
      .delete()
      .eq("id", id)
      .eq("user_id", auth.user.id)
      .select("id")
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      return Response.json({ msg: "Application not found" }, { status: 404 });
    }
    return Response.json({ msg: "Application deleted" });
  } catch (error) {
    return errorResponse(error);
  }
}
