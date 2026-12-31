import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api";
import { mockMyInfo, mockPost, renderWithStore } from "@/test/test-utils";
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

describe("Profile page", () => {
  beforeEach(() => {
    replaceMock.mockClear();
    getMock.mockReset();
    postMock.mockReset();
    localStorage.clear();
  });

  it("redirects to /login and renders skeletons when unauthenticated", () => {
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

  it("fetches profile data before user posts and refetches posts when a new post is added", async () => {
    const user = userEvent.setup();
    getMock.mockImplementation((url) => {
      if (url.includes("/users/profile-data")) {
        return Promise.resolve({ data: mockMyInfo });
      }
      if (url.includes("/users/user-1/posts")) {
        return Promise.resolve({ data: { posts: [mockPost] } });
      }
      return Promise.resolve({ data: { posts: [] } });
    });
    postMock.mockResolvedValueOnce({ data: { message: "success" } });

    renderWithStore(<Page />, {
      preloadedState: {
        auth: {
          userData: null,
          userToken: "prof-tok",
          isAuth: true,
          isError: false,
          isLoading: false,
        },
      },
    });

    expect(await screen.findByRole("heading", { name: "Alice Example" })).toBeInTheDocument();
    expect(await screen.findByText(/Hello world/)).toBeInTheDocument();
    expect(getMock.mock.calls.some(([url]) => url.includes("/users//posts"))).toBe(false);

    const callsBefore = getMock.mock.calls.length;
    await user.type(screen.getByPlaceholderText("What's on your mind?"), "Refetch post");
    await user.click(screen.getByRole("button", { name: "Post" }));

    await waitFor(() => {
      expect(getMock.mock.calls.length).toBeGreaterThan(callsBefore);
    });
  });
});
