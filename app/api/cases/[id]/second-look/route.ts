import { saveSecondLook } from "@/lib/cases.ts";
import { answer, readBody } from "@/lib/http.ts";

/** After the hearing: keep or change the pick on each row where the AI saw it differently. { picks: { C3: "b", ... } }. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return answer(async () => saveSecondLook((await params).id, await readBody(req)));
}
