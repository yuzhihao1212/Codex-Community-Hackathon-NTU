// The AI's one loader: the logo, taken apart. Your project, the other one and the brief spin as three dots,
// then close into the mark and open again. It's what the AI is reading, so the colours are the logo's, not festive ones.
// The motion is in globals.css. With reduced motion it rests as the closed mark.
export function Thinking({ size = 24 }: { size?: number }) {
  return (
    <span className="think" style={{ fontSize: size }} aria-hidden="true">
      <span className="yours" />
      <span className="other" />
      <span className="brief" />
    </span>
  );
}
