import { Suspense } from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { act, screen, waitFor } from "@testing-library/react";
import axios from "axios";
import Page from "./page";
import { mockPost, renderWithStore } from "@/test/test-utils";

const replaceMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock, push: vi.fn() }),
}));

vi.mock("axios", () => ({
  default: {
    request: vi.fn(),
  },
}));

vi.mock("next/image", () => ({
  default: (props: { src: string; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={props.src} alt={props.alt} />
  ),
}));

const requestMock = vi.mocked(axios.request);

describe("Single post page", () => {
  beforeEach(() => {
    replaceMock.mockClear();
    requestMock.mockReset();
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
    requestMock.mockResolvedValueOnce({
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
      expect(requestMock).toHaveBeenCalledWith({
        url: "https://linked-posts.routemisr.com/posts/post-1",
        headers: { token: "tok" },
      });
    });

    expect(await screen.findByText("First comment")).toBeInTheDocument();
    expect(screen.getByText("Second comment")).toBeInTheDocument();
  });
});
