import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createTestStore } from "@/test/test-utils";
import React from "react";
import { Provider } from "react-redux";
import { useAuthGuard } from "./use-auth-guard";

const replaceMock = vi.fn<(path: string) => void>();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock }),
}));

function makeWrapper(isAuth: boolean) {
  const store = createTestStore({
    auth: {
      userData: null,
      userToken: isAuth ? "tok" : null,
      isAuth,
      isError: false,
      isLoading: false,
    },
  });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <Provider store={store}>{children}</Provider>;
  };
}

describe("useAuthGuard", () => {
  beforeEach(() => {
    replaceMock.mockClear();
  });

  it("redirects unauthenticated user to /login in protected mode", () => {
    const { result } = renderHook(() => useAuthGuard("protected"), {
      wrapper: makeWrapper(false),
    });
    expect(result.current).toBe(false);
    expect(replaceMock).toHaveBeenCalledWith("/login");
  });

  it("allows authenticated user in protected mode", () => {
    const { result } = renderHook(() => useAuthGuard("protected"), {
      wrapper: makeWrapper(true),
    });
    expect(result.current).toBe(true);
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it("redirects authenticated user to / in guest mode", () => {
    renderHook(() => useAuthGuard("guest"), {
      wrapper: makeWrapper(true),
    });
    expect(replaceMock).toHaveBeenCalledWith("/");
  });

  it("allows unauthenticated user in guest mode", () => {
    renderHook(() => useAuthGuard("guest"), {
      wrapper: makeWrapper(false),
    });
    expect(replaceMock).not.toHaveBeenCalled();
  });
});
