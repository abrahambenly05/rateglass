type LogoMarkProps = {
  className?: string;
};

export function LogoMark({ className = "h-8 w-8" }: LogoMarkProps) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="#7C3AED" />
      <path
        d="M16 7 L25 23 H7 Z"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M16 9 L16 23" stroke="#C4B5FD" strokeWidth="1.6" />
    </svg>
  );
}
