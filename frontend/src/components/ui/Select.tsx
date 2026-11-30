import type { SelectHTMLAttributes } from "react";

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  /** Classes for the wrapper, e.g. to size the select inside a flex row. */
  wrapperClassName?: string;
};

/**
 * A native select with its own chevron. The browser arrow can't be spaced from the edge,
 * so it is hidden and replaced by an icon with the same padding as the text.
 */
export function Select({ className = "", wrapperClassName = "", children, ...props }: SelectProps) {
  return (
    <div className={`relative ${wrapperClassName}`}>
      <select {...props} className={`w-full cursor-pointer appearance-none pr-10 ${className}`}>
        {children}
      </select>
      <svg
        viewBox="0 0 24 24"
        className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-muted"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </div>
  );
}
