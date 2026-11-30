import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Select } from "./Select";

function renderSelect(onChange = vi.fn()) {
  render(
    <Select
      aria-label="Provider"
      defaultValue="BI"
      onChange={onChange}
      className="pl-3"
      wrapperClassName="w-40"
    >
      <option value="BI">BI</option>
      <option value="ECB">ECB</option>
    </Select>,
  );
  return screen.getByRole("combobox", { name: "Provider" });
}

describe("Select", () => {
  it("renders the options and the default value", () => {
    const select = renderSelect();

    expect(select).toHaveValue("BI");
    expect(screen.getAllByRole("option")).toHaveLength(2);
  });

  it("calls onChange when the user picks another option", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const select = renderSelect(onChange);

    await user.selectOptions(select, "ECB");

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(select).toHaveValue("ECB");
  });

  it("keeps its own classes and adds the ones passed in", () => {
    const select = renderSelect();

    expect(select).toHaveClass("appearance-none", "pr-10", "pl-3");
    expect(select.parentElement).toHaveClass("relative", "w-40");
  });

  it("hides the chevron icon from screen readers", () => {
    const select = renderSelect();

    expect(select.parentElement?.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });
});
