// Shared plumbing for the API routes: read a small JSON body, turn errors into clear answers.
import { LIMITS } from "./config.ts";
import { HttpError } from "./cases.ts";
import { AiUnavailable } from "./llm.ts";

export async function readBody(req: Request): Promise<Record<string, unknown>> {
  const raw = await req.text();
  if (raw.length > LIMITS.bodyBytes) throw new HttpError(413, "That's too much text. Shorten the projects.");
  try {
    const body: unknown = JSON.parse(raw || "{}");
    if (body && typeof body === "object" && !Array.isArray(body)) return body as Record<string, unknown>;
  } catch { /* fall through */ }
  throw new HttpError(400, "Send a JSON object.");
}

export async function answer(work: () => Promise<unknown>): Promise<Response> {
  try {
    return Response.json(await work(), { headers: { "cache-control": "no-store" } });
  } catch (error) {
    if (error instanceof HttpError) return Response.json({ error: error.message }, { status: error.status });
    if (error instanceof AiUnavailable) return Response.json({ error: error.message }, { status: 503 });
    console.error(`[api] ${error instanceof Error ? error.name : "error"}`);
    return Response.json({ error: "Something went wrong. Try again." }, { status: 500 });
  }
}
