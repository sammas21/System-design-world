import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { ZodError, type ZodType } from "zod";
import { getSessionUser } from "./auth";
import { log } from "./log";
import { take, type Limit } from "./rate-limit";

export class HttpError extends Error {
  constructor(public status: number, public code: string, message?: string) {
    super(message ?? code);
  }
}

export type SessionUser = NonNullable<Awaited<ReturnType<typeof getSessionUser>>>;

export function clientIp(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}

/** Rejects cross-site state-changing requests (CSRF defence on top of SameSite=Lax). */
function assertSameOrigin(req: NextRequest) {
  if (req.method === "GET" || req.method === "HEAD") return;
  const origin = req.headers.get("origin");
  if (!origin) {
    const site = req.headers.get("sec-fetch-site");
    if (site && site !== "same-origin" && site !== "none") throw new HttpError(403, "cross_site");
    return;
  }
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (new URL(origin).host !== host) throw new HttpError(403, "cross_site");
}

export async function parseBody<T>(req: NextRequest, schema: ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new HttpError(400, "invalid_json");
  }
  return schema.parse(raw);
}

interface Opts { limit: Limit; bucket: string; auth?: boolean }
type Ctx<P> = { params: Promise<P> };

export function handler<P = Record<string, string>>(
  opts: Opts,
  fn: (req: NextRequest, ctx: { user: SessionUser | null; params: P }) => Promise<NextResponse | Response>,
) {
  return async (req: NextRequest, ctx: Ctx<P>) => {
    const started = Date.now();
    try {
      assertSameOrigin(req);
      const ipLimit = take(`${opts.bucket}:ip:${clientIp(req)}`, { capacity: opts.limit.capacity * 3, perSecond: opts.limit.perSecond * 3 });
      if (!ipLimit.ok) throw Object.assign(new HttpError(429, "rate_limited"), { retryAfter: ipLimit.retryAfter });
      const user = await getSessionUser(req);
      if (opts.auth !== false && !user) throw new HttpError(401, "unauthenticated");
      if (user) {
        const userLimit = take(`${opts.bucket}:u:${user.id}`, opts.limit);
        if (!userLimit.ok) throw Object.assign(new HttpError(429, "rate_limited"), { retryAfter: userLimit.retryAfter });
      }
      const params = (ctx?.params ? await ctx.params : {}) as P;
      return await fn(req, { user, params });
    } catch (err) {
      if (err instanceof ZodError) {
        return NextResponse.json({ error: "invalid_input", issues: err.issues.slice(0, 5).map((i) => ({ path: i.path.join("."), message: i.message })) }, { status: 400 });
      }
      if (err instanceof HttpError) {
        const res = NextResponse.json({ error: err.code, message: err.message }, { status: err.status });
        const ra = (err as HttpError & { retryAfter?: number }).retryAfter;
        if (ra) res.headers.set("Retry-After", String(ra));
        return res;
      }
      const msg = err instanceof Error ? err.message : String(err);
      const dbDown = /ECONNREFUSED|Access denied|pool timeout|connect|ER_ACCESS|ER_BAD_DB/i.test(msg);
      log.error("api.error", { path: req.nextUrl.pathname, method: req.method, msg, ms: Date.now() - started });
      return NextResponse.json(
        { error: dbDown ? "service_unavailable" : "internal_error" },
        { status: dbDown ? 503 : 500 },
      );
    }
  };
}

export const ok = (data: unknown, init?: ResponseInit) => NextResponse.json(data, init);
