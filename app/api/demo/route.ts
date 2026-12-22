import { fakeMode } from "@/lib/config.ts";
import { answer } from "@/lib/http.ts";

/** Whether the demo fill button may show. Only in fake mode, so a live run never has it. */
export async function GET(req: Request) {
  void req.url; // read at request time, never baked into a build
  return answer(async () => ({ fill: fakeMode() }));
}
