import { addReview, reviewerView } from "@/lib/cases.ts";
import { answer, readBody } from "@/lib/http.ts";

type Context = { params: Promise<{ key: string }> };

/** What the professor sees. The AI's view stays hidden until they've answered (?review=<their review id>). */
export async function GET(req: Request, { params }: Context) {
  return answer(async () =>
    reviewerView((await params).key, new URL(req.url).searchParams.get("review") ?? undefined));
}

/** The professor's answer: { name, field, picks, feedbackA, feedbackB }. */
export async function POST(req: Request, { params }: Context) {
  return answer(async () => addReview((await params).key, await readBody(req)));
}
