import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { PostSkeleton, PostSkeletonList } from "./post-skeleton";

describe("PostSkeleton", () => {
  it("renders default single comment skeleton and custom commentCount", () => {
    const { container, rerender } = render(<PostSkeleton />);
    expect(container.querySelectorAll(".h-8.w-8.rounded-full")).toHaveLength(1);

    rerender(<PostSkeleton commentCount={3} />);
    expect(container.querySelectorAll(".h-8.w-8.rounded-full")).toHaveLength(3);
  });
});

describe("PostSkeletonList", () => {
  it("renders default 3 skeletons and custom count", () => {
    const { container, rerender } = render(<PostSkeletonList />);
    expect(container.querySelectorAll(".max-w-2xl")).toHaveLength(3);

    rerender(<PostSkeletonList count={2} />);
    expect(container.querySelectorAll(".max-w-2xl")).toHaveLength(2);
  });
});
