import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
      post: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
    },
  };
});

vi.mock("next/image", () => ({
  default: (props: { src: string; alt: string }) => <img src={props.src} alt={props.alt} />,
}));

const getMock = vi.mocked(api.get);
const postMock = vi.mocked(api.post);

describe("Home page", () => {
  beforeEach(() => {
    replaceMock.mockClear();
    getMock.mockReset();
    postMock.mockReset();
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
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);
  });

  it("fetches posts, renders them, and refreshes feed after adding a post", async () => {
    const user = userEvent.setup();
    getMock.mockResolvedValue({ data: { posts: [mockPost] } });
    postMock.mockResolvedValueOnce({ data: { message: "success" } });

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
      expect(getMock).toHaveBeenCalledWith("/posts?limit=30", {
        headers: { token: "home-tok" },
      });
    });

    expect(await screen.findByText(/Hello world/)).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText("What's on your mind?"), "New home post");
    await user.click(screen.getByRole("button", { name: "Post" }));

    await waitFor(() => {
      expect(getMock).toHaveBeenCalledTimes(2);
    });
  });
});
