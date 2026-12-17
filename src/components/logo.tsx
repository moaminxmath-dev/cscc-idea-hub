export default function Logo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" className={className}>
      <defs>
        <mask id="gaps" fill="#fff">
          <circle cx="100" cy="100" r="90" fill="#fff"/>
          <rect x="96" y="10" width="8" height="180" fill="#000"/>
          <rect x="10" y="96" width="180" height="8" fill="#000"/>
        </mask>
      </defs>
      <g mask="url(#gaps)">
        <path d="M100 100 C 100 50, 50 50, 50 100 C 50 150, 100 150, 100 100 Z" fill="currentColor"/>
        <path d="M100 100 C 150 100, 150 50, 100 50 C 50 50, 50 100, 100 100 Z" fill="#64A0FF"/>
        <path d="M100 100 C 50 100, 50 150, 100 150 C 150 150, 150 100, 100 100 Z" fill="currentColor"/>
        <path d="M100 100 C 100 150, 150 150, 150 100 C 150 50, 100 50, 100 100 Z" fill="currentColor"/>
      </g>
    </svg>
  );
}
