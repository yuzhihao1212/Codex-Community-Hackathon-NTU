import { createCase } from "@/lib/cases.ts";
import { answer, readBody } from "@/lib/http.ts";

/** Start a comparison: { brief, a: {title, text}, b: {title, text}, mine? }. Reads the criteria out of the brief. */
export async function POST(req: Request) {
  return answer(async () => createCase(await readBody(req)));
}
