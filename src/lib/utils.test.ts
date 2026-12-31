import { describe, expect, it, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { cn, useHandleOpenPost } from "./utils";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

describe("cn", () => {
  it("merges Tailwind classes and drops falsy values", () => {
    expect(cn("px-2 py-1", false, undefined, "px-4")).toBe("py-1 px-4");
  });
});

describe("useHandleOpenPost", () => {
  beforeEach(() => {
    pushMock.mockClear();
  });

  it("navigates to the post detail route", () => {
    const { result } = renderHook(() => useHandleOpenPost());
    result.current("post-42");
    expect(pushMock).toHaveBeenCalledWith("/post/post-42");
  });
});
