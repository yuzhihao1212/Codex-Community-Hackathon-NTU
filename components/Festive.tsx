// Christmas pixel art. Decoration only: it carries no meaning and screen readers skip it.
// Set FESTIVE to false after Christmas and every sprite disappears.
export const FESTIVE = true;

// One letter per pixel. K is the ink outline; lower case is the shaded side of its upper-case colour.
const PALETTE: Record<string, string> = {
  K: "#16151a",
  R: "#d63a3a", r: "#a82424", P: "#f4766a",
  W: "#ffffff", w: "#dfe3ec",
  G: "#2f9e58", g: "#1f7a42", H: "#5cc480",
  Y: "#f6c343", y: "#d49a1e",
  B: "#8a5a2b", b: "#6b431e",
  L: "#b69cff", l: "#8f74e0", p: "#dccfff",
  S: "#d63a3a", // scarves and hat bands: recoloured per side
};
/** Recolours the red parts: lilac for your side, ink for the other side. */
const TONES: Record<string, Record<string, string>> = {
  lilac: { R: "L", r: "l", P: "p", S: "L" },
  ink: { S: "K" },
};

const SPRITES = {
  hat: [
    "......KKKK......",
    "....KKRRRRKK....",
    "...KRRRPRRRRKKK.",
    "..KRRRPRRRRRKWWK",
    "..KRRPRRRRRrKWWK",
    ".KRRRRRRRRRrrKK.",
    ".KRRRRRRRRRRrK..",
    "KKKKKKKKKKKKKK..",
    "KWWWWWWWWWWWWK..",
    "KWWWWWWWWWWwwK..",
    "KwwwwwwwwwwwwK..",
    ".KKKKKKKKKKKK...",
  ],
  tree: [
    ".......KK.......",
    "......KYYK......",
    ".....KYYYYK.....",
    "......KYYK......",
    "......KHGK......",
    ".....KHGGgK.....",
    "....KHGGGGgK....",
    "...KHGGRGGGgK...",
    "....KGGGGGgK....",
    "...KHGGGGGGgK...",
    "..KHGGGGGYGGgK..",
    ".KHGGLGGGGGGGgK.",
    "..KKGGGGGGGgKK..",
    "..KHGGGGGGGGgK..",
    ".KHGGGYGGGRGGgK.",
    "KHGGGGGGGGGGGGgK",
    "KKKKKKKBBKKKKKKK",
    "......KBbK......",
    "......KBbK......",
    "......KKKK......",
  ],
  gift: [
    "...KK....KK...",
    "..KYYK..KYYK..",
    "..KYyYKKYyYK..",
    "...KYYYYYYK...",
    ".KKKKKYYKKKKK.",
    "KLLLLKYYKLLLLK",
    "KLLLLKYYKLLLlK",
    "KKKKKKYYKKKKKK",
    ".KLLLKYYKLLlK.",
    ".KLLLKYYKLLlK.",
    ".KLLLKYYKLLlK.",
    ".KLLLKYYKLllK.",
    ".KllllyyllllK.",
    ".KKKKKKKKKKKK.",
  ],
  bauble: [
    "....KK....",
    "...KYYK...",
    "...KYyK...",
    "..KKKKKK..",
    ".KRRRRRRK.",
    "KRPPRRRRrK",
    "KRPRRRRRrK",
    "KRRRRRRRrK",
    "KRRRRRRrrK",
    "KRRRRRrrrK",
    ".KRRrrrrK.",
    "..KKKKKK..",
  ],
  snowman: [
    "...KKKKK....",
    "...KSSSK....",
    "..KKKKKKK...",
    "..KWWWWWK...",
    ".KWWKWKWWK..",
    ".KWWWWWYYYK.",
    ".KWWWWWWwK..",
    "..KSSSSSSK..",
    ".KKSSKKKKK..",
    "KWWSSWWWWwK.",
    "KWWWKWWWWwK.",
    "KWWWWWWWWwK.",
    "KWWWKWWWwwK.",
    ".KWWWWWwwK..",
    "..KKKKKKK...",
  ],
  bow: [
    ".KKKK.....KKKK.",
    "KRRRRK...KRRRRK",
    "KRPRRRKKKRRRRrK",
    "KRRRRRKYKRRRRrK",
    "KRRRRRKYKRRRrrK",
    "KRRrrKKKKKRrrrK",
    ".KKKKRK.KRKKKK.",
    "...KRRK.KRRK...",
    "...KRK...KRK...",
    "...KK.....KK...",
  ],
};

export function Sprite({ name, px = 3, tone, className }: {
  name: keyof typeof SPRITES;
  /** Screen pixels per sprite pixel. Whole numbers stay sharp. */
  px?: number;
  tone?: "lilac" | "ink";
  className?: string;
}) {
  if (!FESTIVE) return null;
  const rows = SPRITES[name];
  const rects = [];
  for (let y = 0; y < rows.length; y++) {
    // Join each run of one colour into a single rectangle.
    for (let x = 0; x < rows[y].length;) {
      const letter = rows[y][x];
      let end = x + 1;
      while (rows[y][end] === letter) end++;
      if (letter !== ".") {
        const fill = PALETTE[(tone && TONES[tone][letter]) || letter];
        rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={end - x} height={1} fill={fill} />);
      }
      x = end;
    }
  }
  const width = rows[0].length, height = rows.length;
  return (
    <span className={className ? `sprite ${className}` : "sprite"} aria-hidden>
      <svg width={width * px} height={height * px} viewBox={`0 0 ${width} ${height}`} shapeRendering="crispEdges">{rects}</svg>
    </span>
  );
}

/** A tree with a present under it, for the quiet corner at the foot of a step. */
export function TreeAndGift() {
  if (!FESTIVE) return null;
  return (
    <span className="sprite-scene" aria-hidden>
      <Sprite name="tree" px={3} />
      <Sprite name="gift" px={2} />
    </span>
  );
}
