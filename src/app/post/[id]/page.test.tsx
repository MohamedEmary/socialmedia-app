import { Suspense } from "react";
import { act, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api";
import { mockPost, renderWithStore } from "@/test/test-utils";
import Page from "./page";

const replaceMock = vi.fn<(path: string) => void>();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock, push: vi.fn<(path: string) => void>() }),
}));

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    api: {
      get: vi.fn(),
    },
  };
});

vi.mock("next/image", () => ({
  default: (props: { src: string; alt: string }) => <img src={props.src} alt={props.alt} />,
}));

const getMock = vi.mocked(api.get);

describe("Single post page", () => {
  beforeEach(() => {
    replaceMock.mockClear();
    getMock.mockReset();
  });

  it("redirects to /login and renders skeleton when unauthenticated", async () => {
    let container!: HTMLElement;
    await act(async () => {
      const rendered = renderWithStore(
        <Suspense fallback={null}>
          <Page params={Promise.resolve({ id: "post-1" })} />
        </Suspense>,
        {
          preloadedState: {
            auth: {
              userData: null,
              userToken: null,
              isAuth: false,
              isError: false,
              isLoading: false,
            },
          },
        }
      );
      container = rendered.container;
    });
    expect(replaceMock).toHaveBeenCalledWith("/login");
    expect(container.querySelectorAll(".h-8.w-8.rounded-full")).toHaveLength(3);
  });

  it("resets stale singlePost, fetches target post, and displays all comments", async () => {
    getMock.mockResolvedValueOnce({
      data: { message: "success", post: mockPost },
    });

    await act(async () => {
      renderWithStore(
        <Suspense fallback={null}>
          <Page params={Promise.resolve({ id: "post-1" })} />
        </Suspense>,
        {
          preloadedState: {
            auth: {
              userData: null,
              userToken: "tok",
              isAuth: true,
              isError: false,
              isLoading: false,
            },
            posts: {
              allPosts: null,
              myPosts: null,
              isLoading: false,
              isError: false,
              postComments: null,
              singlePost: { ...mockPost, id: "stale-post" },
              myInfo: null,
              myId: null,
            },
          },
        }
      );
    });

    await waitFor(() => {
      expect(getMock).toHaveBeenCalledWith("/posts/post-1", {
        headers: { token: "tok" },
      });
    });

    expect(await screen.findByText("First comment")).toBeInTheDocument();
    expect(screen.getByText("Second comment")).toBeInTheDocument();
  });
});
