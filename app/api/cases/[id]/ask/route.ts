import { askFollowUp } from "@/lib/cases.ts";
import { answer, readBody } from "@/lib/http.ts";

/** Interactive cross-examination: { criterionId, question }. Only allowed after picks and verdicts exist. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return answer(async () => askFollowUp((await params).id, await readBody(req)));
}
