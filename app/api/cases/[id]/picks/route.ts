import { savePicks } from "@/lib/cases.ts";
import { answer, readBody } from "@/lib/http.ts";

/** The student's own call on each criterion: { picks: { C1: "a" | "b" | "even", ... } }. Must come before any agent runs. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return answer(async () => savePicks((await params).id, await readBody(req)));
}
