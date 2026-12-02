import { render } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";

import { rateDetailTitle } from "../../lib/pageTitle";
import { PageTitle } from "./PageTitle";

describe("PageTitle", () => {
  afterEach(() => {
    document.title = "";
  });

  it("sets a fixed title", () => {
    render(
      <MemoryRouter>
        <PageTitle title="Currency converter" />
      </MemoryRouter>,
    );

    expect(document.title).toBe("Currency converter · RateGlass");
  });

  it("builds the title from the URL", () => {
    render(
      <MemoryRouter initialEntries={["/rates/usd"]}>
        <Routes>
          <Route path="/rates/:base" element={<PageTitle title={rateDetailTitle} />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(document.title).toBe("USD to IDR · RateGlass");
  });

  it("uses the home title when no title is given", () => {
    render(
      <MemoryRouter>
        <PageTitle />
      </MemoryRouter>,
    );

    expect(document.title).toBe("RateGlass · Exchange rates, crystal clear");
  });
});
