import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ChangeBadge } from "./ChangeBadge";

describe("ChangeBadge", () => {
  it("shows a dash when there is no previous rate", () => {
    render(<ChangeBadge value={null} />);

    expect(screen.getByText("-")).toHaveClass("text-muted");
  });

  it("shows zero in the neutral style", () => {
    render(<ChangeBadge value={0} />);

    expect(screen.getByText("0,00%")).toHaveClass("text-muted");
  });

  it("shows a rise in green with a plus sign", () => {
    render(<ChangeBadge value={1.25} />);

    const badge = screen.getByText("+1,25%");
    expect(badge).toHaveClass("text-green-800");
    expect(badge).not.toHaveClass("text-red-800");
  });

  it("shows a fall in red with a minus sign", () => {
    render(<ChangeBadge value={-0.5} />);

    const badge = screen.getByText("-0,50%");
    expect(badge).toHaveClass("text-red-800");
    expect(badge).not.toHaveClass("text-green-800");
  });
});
