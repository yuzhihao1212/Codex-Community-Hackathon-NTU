// The browser's one way to call the app's own API. Errors carry the server's plain-words message.
import type { AgentProgressEvent } from "@/lib/types.ts";

export async function api<T>(path: string, body?: unknown, method?: "GET" | "POST"): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method: method ?? (body === undefined ? "GET" : "POST"),
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new Error(data.error ?? "Something went wrong. Try again.");
  return data as T;
}

/**
 * Calls a POST API route with `Accept: text/event-stream`, forwarding live `progress` events as
 * they arrive and resolving with the final `result` payload. Falls back cleanly to JSON responses.
 */
export async function apiStream<T>(
  path: string,
  body: unknown,
  onProgress?: (event: AgentProgressEvent) => void,
): Promise<T> {
  const headers: Record<string, string> = { accept: "text/event-stream" };
  if (body !== undefined) headers["content-type"] = "application/json";

  const res = await fetch(`/api${path}`, {
    method: "POST",
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });

  const contentType = res.headers.get("content-type") ?? "";
  if (!contentType.includes("text/event-stream") || !res.body) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) throw new Error(data.error ?? "Something went wrong. Try again.");
    return data as T;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finalResult: T | undefined;
  let streamError: string | undefined;

  const flushFrame = (frame: string) => {
    let eventName = "message";
    const dataLines: string[] = [];
    for (const line of frame.split("\n")) {
      if (line.startsWith("event:")) eventName = line.slice(6).trim();
      else if (line.startsWith("data:")) dataLines.push(line.slice(5).trim());
    }
    if (!dataLines.length) return;
    const raw = dataLines.join("\n");
    const parsed = JSON.parse(raw) as unknown;
    if (eventName === "progress") onProgress?.(parsed as AgentProgressEvent);
    else if (eventName === "result") finalResult = parsed as T;
    else if (eventName === "error") {
      streamError = (parsed as { error?: string }).error ?? "Something went wrong. Try again.";
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let boundary = buffer.indexOf("\n\n");
    while (boundary >= 0) {
      const frame = buffer.slice(0, boundary).trim();
      buffer = buffer.slice(boundary + 2);
      if (frame) flushFrame(frame);
      boundary = buffer.indexOf("\n\n");
    }
  }
  if (buffer.trim()) flushFrame(buffer.trim());

  if (streamError) throw new Error(streamError);
  if (finalResult === undefined) throw new Error("Stream ended before returning a result.");
  return finalResult;
}
