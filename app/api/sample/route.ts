import { SAMPLE_A, SAMPLE_B, SAMPLE_BRIEF } from "@/lib/sample.ts";

/** A made-up brief and two made-up projects, for trying the flow without uploading anything. */
export function GET() {
  return Response.json({ brief: SAMPLE_BRIEF, a: SAMPLE_A, b: SAMPLE_B });
}
