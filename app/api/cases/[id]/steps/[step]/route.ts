import { runStep } from "@/lib/cases.ts";
import { streamAnswer } from "@/lib/http.ts";

/** Run one round of the hearing, in order: advocates, rebuttals, verdicts. Supports SSE progress streaming. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string; step: string }> }) {
  const { id, step } = await params;
  return streamAnswer(req, (emit) => runStep(id, step, emit));
}
