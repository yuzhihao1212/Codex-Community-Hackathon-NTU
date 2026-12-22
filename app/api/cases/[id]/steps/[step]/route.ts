import { runStep } from "@/lib/cases.ts";
import { answer } from "@/lib/http.ts";

/** Run one round of the hearing, in order: advocates, rebuttals, verdicts. One request per round keeps each short. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string; step: string }> }) {
  return answer(async () => {
    const { id, step } = await params;
    return runStep(id, step);
  });
}
