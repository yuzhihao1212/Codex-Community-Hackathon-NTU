import { askFollowUp } from "@/lib/cases.ts";
import { readBody, streamAnswer } from "@/lib/http.ts";

/** Interactive cross-examination: { criterionId, question }. Supports SSE progress streaming. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return streamAnswer(req, async (emit) => askFollowUp(id, await readBody(req), emit));
}
