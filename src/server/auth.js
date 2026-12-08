import jwt from "jsonwebtoken";

export function authenticateRequest(request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) {
    return {
      response: Response.json(
        { message: "No token, authorization denied" },
        { status: 401 }
      ),
    };
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    return { user: { id: decoded.id } };
  } catch {
    return {
      response: Response.json({ message: "Token invalid" }, { status: 401 }),
    };
  }
}

export function errorResponse(error, key = "msg") {
  return Response.json(
    { [key]: error instanceof Error ? error.message : "Unexpected error" },
    { status: error?.status || 500 }
  );
}
