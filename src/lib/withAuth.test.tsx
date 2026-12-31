import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import withAuth from "./withAuth";

const replaceMock = vi.fn();

vi.mock("next/router", () => ({
  useRouter: () => ({ replace: replaceMock }),
}));

function SampleComponent({ label }: { label: string }) {
  return <div>{label}</div>;
}

describe("withAuth", () => {
  beforeEach(() => {
    replaceMock.mockClear();
    localStorage.clear();
  });

  it("redirects to /login when no token exists", () => {
    const Wrapped = withAuth(SampleComponent);
    render(<Wrapped label="Protected" />);
    expect(replaceMock).toHaveBeenCalledWith("/login");
    expect(screen.getByText("Protected")).toBeInTheDocument();
  });

  it("does not redirect when a token exists", () => {
    localStorage.setItem("token", "valid-token");
    const Wrapped = withAuth(SampleComponent);
    render(<Wrapped label="Protected" />);
    expect(replaceMock).not.toHaveBeenCalled();
    expect(screen.getByText("Protected")).toBeInTheDocument();
  });

  it("sets a descriptive displayName", () => {
    const Wrapped = withAuth(SampleComponent);
    expect(Wrapped.displayName).toBe("WithAuth(SampleComponent)");

    const NamedDisplay = () => <div>Hi</div>;
    NamedDisplay.displayName = "CustomName";
    expect(withAuth(NamedDisplay).displayName).toBe("WithAuth(CustomName)");

    const Anonymous = withAuth(() => <div>Anon</div>);
    expect(Anonymous.displayName).toMatch(/^WithAuth\(/);
  });
});
