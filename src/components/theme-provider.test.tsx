import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import React from "react";
import { ThemeProvider } from "./theme-provider";

const providerPropsSpy = vi.fn();

vi.mock("next-themes", () => ({
  ThemeProvider: ({
    children,
    ...props
  }: {
    children: React.ReactNode;
    attribute?: string;
    defaultTheme?: string;
  }) => {
    providerPropsSpy(props);
    return <div data-testid="theme-provider">{children}</div>;
  },
}));

describe("ThemeProvider", () => {
  it("forwards props and renders children", () => {
    render(
      <ThemeProvider attribute="class" defaultTheme="dark">
        <span>Themed content</span>
      </ThemeProvider>
    );

    expect(screen.getByText("Themed content")).toBeInTheDocument();
    expect(providerPropsSpy).toHaveBeenCalledWith({
      attribute: "class",
      defaultTheme: "dark",
    });
  });
});
