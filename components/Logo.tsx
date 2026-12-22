// The mark: two projects overlap on one brief. Lilac is yours, black is the other one, the ring is the brief.
// The start page draws the same three shapes at full size, where each one is a button.
export function Mark({ height = 20 }: { height?: number }) {
  return (
    <svg className="mark" viewBox="16 56 224 144" width={(height * 224) / 144} height={height} aria-hidden>
      <path fill="var(--accent)" d="M128 68.13A72 72 0 1 0 128 187.87A72 72 0 0 1 128 68.13z" />
      <path fill="var(--ink)" d="M128 68.13A72 72 0 1 1 128 187.87A72 72 0 0 0 128 68.13z" />
      <path fill="var(--ink)" fillRule="evenodd" d="M146 128a18 18 0 1 1-36 0a18 18 0 1 1 36 0zM137 128a9 9 0 1 0-18 0a9 9 0 1 0 18 0z" />
    </svg>
  );
}
