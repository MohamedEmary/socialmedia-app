import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ModeToggle } from "./dark-toggle";

const setThemeMock = vi.fn();

vi.mock("next-themes", () => ({
  useTheme: () => ({ setTheme: setThemeMock }),
}));

describe("ModeToggle", () => {
  beforeEach(() => {
    setThemeMock.mockClear();
  });

  it("switches between light, dark, and system themes", async () => {
    const user = userEvent.setup();
    render(<ModeToggle />);

    await user.click(screen.getByRole("button", { name: "Toggle theme" }));
    await user.click(screen.getByText("Light"));
    expect(setThemeMock).toHaveBeenCalledWith("light");

    await user.click(screen.getByRole("button", { name: "Toggle theme" }));
    await user.click(screen.getByText("Dark"));
    expect(setThemeMock).toHaveBeenCalledWith("dark");

    await user.click(screen.getByRole("button", { name: "Toggle theme" }));
    await user.click(screen.getByText("System"));
    expect(setThemeMock).toHaveBeenCalledWith("system");
  });
});
