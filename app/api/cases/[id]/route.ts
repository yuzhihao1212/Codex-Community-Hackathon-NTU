import { getCase } from "@/lib/cases.ts";
import { answer } from "@/lib/http.ts";

/** The student's view of their comparison, including any professor reviews that have come in. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return answer(async () => getCase((await params).id));
}
