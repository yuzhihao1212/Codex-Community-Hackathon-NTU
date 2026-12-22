// Shared plumbing for the API routes: read a small JSON body, turn errors into clear answers,
// and optionally stream live AgentProgressEvents over SSE when the client sends Accept: text/event-stream.
import { LIMITS } from "./config.ts";
import { HttpError } from "./cases.ts";
import { AiUnavailable } from "./llm.ts";
import type { ProgressSink } from "./types.ts";

export async function readBody(req: Request): Promise<Record<string, unknown>> {
  const raw = await req.text();
  if (raw.length > LIMITS.bodyBytes) throw new HttpError(413, "That's too much text. Shorten the projects.");
  try {
    const body: unknown = JSON.parse(raw || "{}");
    if (body && typeof body === "object" && !Array.isArray(body)) return body as Record<string, unknown>;
  } catch { /* fall through */ }
  throw new HttpError(400, "Send a JSON object.");
}

function errorPayload(error: unknown): { status: number; message: string } {
  if (error instanceof HttpError) return { status: error.status, message: error.message };
  if (error instanceof AiUnavailable) return { status: 503, message: error.message };
  console.error(`[api] ${error instanceof Error ? error.name : "error"}`);
  return { status: 500, message: "Something went wrong. Try again." };
}

export async function answer(work: () => Promise<unknown>): Promise<Response> {
  try {
    return Response.json(await work(), { headers: { "cache-control": "no-store" } });
  } catch (error) {
    const { status, message } = errorPayload(error);
    return Response.json({ error: message }, { status });
  }
}

/**
 * Content-negotiated response for long-running agent routes:
 * - `Accept: text/event-stream` -> SSE streaming `progress`, `result`, and `error` events.
 * - Anything else -> plain JSON via `answer()` for full backward compatibility.
 */
export async function streamAnswer(
  req: Request,
  work: (emit: ProgressSink) => Promise<unknown>,
): Promise<Response> {
  const wantsStream = req.headers.get("accept")?.includes("text/event-stream") ?? false;
  if (!wantsStream) return answer(() => work(() => {}));

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const send = (event: string, data: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
        } catch {
          closed = true;
        }
      };
      try {
        const result = await work((ev) => send("progress", ev));
        send("result", result);
      } catch (error) {
        const { message } = errorPayload(error);
        send("error", { error: message });
      } finally {
        if (!closed) {
          closed = true;
          controller.close();
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
    },
  });
}
