import { NextRequest, NextResponse } from "next/server";
import { maxUploadBytes, uploadMedia } from "../../media-upload";
import { baseUrl, mediaUrl } from "../../storefront";

const sessionCookie = "chanvor_session";
const sessionActions = {
  login: "auth/login",
  verify: "auth/signup/verify",
  google: "auth/google",
} as const;
const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  path: "/",
  maxAge: 7 * 24 * 60 * 60,
} as const;

function reply(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function secureCookie(request: NextRequest) {
  return request.nextUrl.protocol === "https:" || process.env.NODE_ENV === "production";
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function imageSource(value: string) {
  if (/^data:image\/(?:webp|jpeg|png);base64,[a-z\d+/]+={0,2}$/i.test(value)) return value;
  if (URL.canParse(value) && new URL(value).protocol === "https:") return value;
  return mediaUrl(value) ?? "";
}

function profile(value: unknown) {
  const fields = asRecord(value);
  if (typeof fields.id !== "string" || typeof fields.email !== "string") return null;
  return {
    email: fields.email,
    fullName: typeof fields.full_name === "string" ? fields.full_name : "",
    image: typeof fields.image === "string" ? imageSource(fields.image) : "",
    dob: typeof fields.dob === "string" ? fields.dob : "",
    gender: typeof fields.gender === "string" ? fields.gender : "",
  };
}

async function backend(path: string, method: string, body?: object, token?: string) {
  const base = baseUrl(process.env.API_BASE_URL);
  if (!base) throw new Error("Missing backend URL");
  return fetch(new URL(path, base), {
    method,
    headers: {
      ...(body && { "Content-Type": "application/json" }),
      ...(token && { Authorization: "Bearer " + token }),
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(15_000),
  });
}

function isSameSiteRequest(request: NextRequest) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return false;
  const origin = request.headers.get("origin");
  return !origin || (URL.canParse(origin) && new URL(origin).host === request.headers.get("host"));
}

async function readJson(request: NextRequest) {
  if (!isSameSiteRequest(request)) return null;
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return null;
  const text = await request.text();
  if (text.length > 8_192) return null;
  return asRecord(JSON.parse(text));
}

async function readProfileForm(request: NextRequest) {
  const type = request.headers.get("content-type");
  if (!request.body || !type?.startsWith("multipart/form-data;")) return null;
  const limit = maxUploadBytes + 16 * 1024;
  let bytes = 0;
  const stream = request.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      bytes += chunk.byteLength;
      if (bytes > limit) controller.error(new RangeError("Profile form is too large"));
      else controller.enqueue(chunk);
    },
  }));
  return new Response(stream, { headers: { "Content-Type": type } }).formData();
}

async function isProfilePhoto(file: File) {
  const header = Buffer.from(await file.slice(0, 12).arrayBuffer());
  switch (file.type) {
    case "image/jpeg": return header.subarray(0, 3).toString("hex") === "ffd8ff";
    case "image/png": return header.subarray(0, 8).toString("hex") === "89504e470d0a1a0a";
    case "image/gif": return /^GIF8[79]a$/.test(header.subarray(0, 6).toString("ascii"));
    case "image/webp": return header.subarray(0, 4).toString("ascii") === "RIFF" &&
      header.subarray(8, 12).toString("ascii") === "WEBP";
    default: return false;
  }
}

async function profileRequest(request: NextRequest, method: "GET" | "PATCH", body?: object) {
  const token = request.cookies.get(sessionCookie)?.value;
  if (!token) return reply({}, 401);
  const result = await backend(method === "GET" ? "auth/me" : "auth/profile", method, body, token);
  if (!result.ok) {
    const response = reply({}, result.status);
    if (result.status === 401) response.cookies.set(sessionCookie, "", {
      ...cookieOptions, maxAge: 0, secure: secureCookie(request),
    });
    return response;
  }
  const data = profile(await result.json());
  return data ? reply(data) : reply({}, 502);
}

export async function GET(request: NextRequest, { params }: RouteContext<"/api/account/[action]">) {
  if ((await params).action !== "me") return reply({}, 404);
  try {
    return await profileRequest(request, "GET");
  } catch {
    return reply({}, 503);
  }
}

export async function PATCH(request: NextRequest, { params }: RouteContext<"/api/account/[action]">) {
  if ((await params).action !== "profile") return reply({}, 404);
  if (!isSameSiteRequest(request)) return reply({}, 403);
  const token = request.cookies.get(sessionCookie)?.value;
  if (!token) return reply({}, 401);
  const fields = await readProfileForm(request).catch((error: unknown) =>
    error instanceof RangeError ? reply({}, 413) : null);
  if (fields instanceof Response) return fields;
  if (!fields) return reply({}, 400);
  const fullName = fields.get("full_name");
  const dob = fields.get("dob");
  const gender = fields.get("gender");
  const photo = fields.get("image");
  if (typeof fullName !== "string" || !fullName.trim() || fullName.trim().length > 120 ||
      typeof gender !== "string" || !gender.trim() || gender.trim().length > 40 ||
      typeof dob !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
    return reply({}, 400);
  }
  const birth = new Date(dob);
  if (!Number.isFinite(birth.getTime()) || birth.toISOString().slice(0, 10) !== dob || dob < "1900-01-01" || birth > new Date()) {
    return reply({}, 400);
  }
  try {
    let image: string | undefined;
    if (photo !== null) {
      if (!(photo instanceof File) || photo.size === 0) return reply({}, 400);
      if (photo.size > maxUploadBytes) return reply({}, 413);
      if (!await isProfilePhoto(photo)) return reply({}, 415);
      const current = await profileRequest(request, "GET");
      if (!current.ok) return current;
      try {
        image = await uploadMedia(photo);
      } catch {
        return reply({ code: "upload_failed" }, 502);
      }
    }
    return await profileRequest(request, "PATCH", { full_name: fullName, image, dob, gender });
  } catch {
    return reply({}, 503);
  }
}

export async function POST(request: NextRequest, { params }: RouteContext<"/api/account/[action]">) {
  const { action } = await params;
  const body = await readJson(request).catch(() => null);
  if (!body) return reply({}, 400);
  if (action === "logout") {
    const response = reply({});
    response.cookies.set(sessionCookie, "", { ...cookieOptions, maxAge: 0, secure: secureCookie(request) });
    return response;
  }

  try {
    if (action === "signup") {
      const result = await backend("auth/signup", "POST", { email: body.email, password: body.password });
      return reply({}, result.status);
    }

    if (action !== "login" && action !== "verify" && action !== "google") return reply({}, 404);
    const fields = action === "google" ? { credential: body.credential }
      : action === "verify" ? { email: body.email, otp: body.otp }
      : { email: body.email, password: body.password };
    const result = await backend(sessionActions[action], "POST", fields);
    if (!result.ok) return reply({}, result.status);
    const data = asRecord(await result.json());
    const user = profile(data.user);
    if (!user || typeof data.accessToken !== "string" || !data.accessToken) return reply({}, 502);
    const response = reply(user);
    response.cookies.set(sessionCookie, data.accessToken, { ...cookieOptions, secure: secureCookie(request) });
    return response;
  } catch {
    return reply({}, 503);
  }
}
