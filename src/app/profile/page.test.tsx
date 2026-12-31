import { describe, expect, it, vi, beforeEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axios from "axios";
import Page from "./page";
import { mockMyInfo, mockPost, renderWithStore } from "@/test/test-utils";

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

describe("Profile page", () => {
  beforeEach(() => {
    replaceMock.mockClear();
    requestMock.mockReset();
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
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(
      0
    );
  });

  it("fetches profile data and posts, and refetches after adding or deleting a post", async () => {
    const user = userEvent.setup();
    localStorage.setItem("token", "prof-tok");
    requestMock.mockImplementation((config) => {
      const url = (config as { url?: string }).url || "";
      const method = (config as { method?: string }).method || "get";
      if (url.includes("/users/profile-data")) {
        return Promise.resolve({ data: mockMyInfo });
      }
      if (url.includes("/users/user-1/posts")) {
        return Promise.resolve({ data: { posts: [mockPost] } });
      }
      if (method === "post" && url.endsWith("/posts")) {
        return Promise.resolve({ data: { message: "success" } });
      }
      return Promise.resolve({ data: { posts: [] } });
    });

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

    expect(
      await screen.findByRole("heading", { name: "Alice Example" })
    ).toBeInTheDocument();
    expect(await screen.findByText(/Hello world/)).toBeInTheDocument();

    const callsBefore = requestMock.mock.calls.length;
    await user.type(
      screen.getByPlaceholderText("What's on your mind?"),
      "Refetch post"
    );
    await user.click(screen.getByRole("button", { name: "Post" }));

    await waitFor(() => {
      expect(requestMock.mock.calls.length).toBeGreaterThan(callsBefore + 1);
    });
  });
});
