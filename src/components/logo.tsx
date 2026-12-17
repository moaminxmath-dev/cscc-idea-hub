const head = { cx: 318, cy: 157, r: 65 };
const body = "M202 219Q222 203 250 199A80 80 0 0 0 386 199Q414 203 434 219Q436 245 405 265Q385 275 355 262Q318 245 281 262Q250 275 231 265Q200 245 202 219Z";
const people = [
  ["", "0px", "-60px", "currentColor"],
  ["translate(109 362) rotate(-90) translate(-318 -157)", "-60px", "0px", "currentColor"],
  ["translate(522 360) rotate(90) translate(-318 -157)", "60px", "0px", "currentColor"],
  ["translate(-4 264)", "0px", "60px", "var(--accent)"],
];

export default function Logo() {
  return (
    <svg viewBox="30 80 580 470" className="h-10 w-12 shrink-0 text-foreground" role="img" aria-label="CSCC logo">
      {people.map(([transform, x, y, fill]) => (
        <g key={y + x} className="join" style={{ "--x": x, "--y": y } as React.CSSProperties}>
          <g transform={transform} fill={fill}>
            <circle {...head} />
            <path d={body} />
          </g>
        </g>
      ))}
    </svg>
  );
}
