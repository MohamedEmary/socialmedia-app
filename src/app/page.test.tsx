import { describe, expect, it, vi, beforeEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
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

describe("Home page", () => {
  beforeEach(() => {
    replaceMock.mockClear();
    requestMock.mockReset();
  });

  it("redirects to /login and shows skeletons when unauthenticated", () => {
    const { container } = renderWithStore(<Page />, {
      preloadedState: {
        auth: {
          userData: null,
          userToken: null,
          isAuth: false,
          isError: false,
          isLoading: false,
        },
      },
    });

    expect(replaceMock).toHaveBeenCalledWith("/login");
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(
      0
    );
  });

  it("fetches and renders posts when authenticated", async () => {
    requestMock.mockResolvedValueOnce({ data: { posts: [mockPost] } });

    renderWithStore(<Page />, {
      preloadedState: {
        auth: {
          userData: null,
          userToken: "home-tok",
          isAuth: true,
          isError: false,
          isLoading: false,
        },
      },
    });

    await waitFor(() => {
      expect(requestMock).toHaveBeenCalledWith({
        url: "https://linked-posts.routemisr.com/posts?limit=30",
        headers: { token: "home-tok" },
      });
    });

    expect(await screen.findByText(/Hello world/)).toBeInTheDocument();
  });
});
