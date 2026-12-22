// Runs the sample case through every step and prints it. Fake mode unless FAKE_AI=false.
import { createCase, runStep, savePicks } from "../lib/cases.ts";
import { fakeMode } from "../lib/config.ts";
import { SAMPLE_A, SAMPLE_B, SAMPLE_BRIEF } from "../lib/sample.ts";

let c = await createCase({ brief: SAMPLE_BRIEF, a: SAMPLE_A, b: SAMPLE_B, mine: "a" });
c = await savePicks(c.id, { picks: Object.fromEntries(c.criteria.map((x) => [x.id, "a"])) });
for (const step of ["advocates", "rebuttals", "verdicts"]) c = await runStep(c.id, step);

const name = { a: c.projects.a.title, b: c.projects.b.title, even: "Too close to call" };
console.log(`\n${name.a} vs ${name.b}  (${fakeMode() ? "FAKE answers, no AI call made" : "live AI"})\n`);
for (const criterion of c.criteria) {
  const v = c.hearing.verdicts!.find((x) => x.criterionId === criterion.id)!;
  console.log(`${criterion.id} ${criterion.name}`);
  for (const side of ["a", "b"] as const) {
    const p = c.hearing.advocates![side].points.find((x) => x.criterionId === criterion.id);
    if (p) console.log(`   ${name[side]}: "${p.quotes[0]}"`);
  }
  console.log(`   You picked: ${name[c.studentPicks![criterion.id]]}   Upper hand: ${name[v.upperHand]}${v.stable ? "" : " (flipped on swap)"}`);
  console.log(`   Next step for ${name.a}: ${v.nextStepA}\n`);
}
for (const side of ["a", "b"] as const) console.log(`${name[side]}'s advocate concedes: ${c.hearing.rebuttals![side].learn}`);
console.log(`\nStudent link: /case/${c.id}\nProfessor link: /review/${c.reviewKey}\n`);
