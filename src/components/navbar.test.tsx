import { describe, expect, it, vi, beforeEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axios from "axios";
import { Navbar } from "./navbar";
import { mockMyInfo, renderWithStore } from "@/test/test-utils";

let currentPath = "/";

vi.mock("next/navigation", () => ({
  usePathname: () => currentPath,
}));

vi.mock("next/image", () => ({
  default: (props: { src: string | { src: string }; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={typeof props.src === "string" ? props.src : "logo.png"}
      alt={props.alt}
    />
  ),
}));

vi.mock("next-themes", () => ({
  useTheme: () => ({ setTheme: vi.fn() }),
}));

vi.mock("axios", () => ({
  default: {
    request: vi.fn(),
  },
}));

const requestMock = vi.mocked(axios.request);

describe("Navbar", () => {
  beforeEach(() => {
    currentPath = "/";
    requestMock.mockReset();
    requestMock.mockResolvedValue({ data: mockMyInfo });
  });

  it("renders brand link and dispatches getMyData when authenticated", async () => {
    const { store } = renderWithStore(<Navbar />, {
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
          singlePost: null,
          myInfo: mockMyInfo,
          myId: mockMyInfo.user._id,
        },
      },
    });

    expect(await screen.findByText("Yap")).toBeInTheDocument();
    await waitFor(() => {
      expect(requestMock).toHaveBeenCalledWith({
        url: "https://linked-posts.routemisr.com/users/profile-data",
        headers: { token: "tok" },
      });
    });

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "UN" }));
    expect(screen.getByText("Profile")).toBeInTheDocument();
    await user.click(screen.getByText("Log out"));
    expect(store.getState().auth.isAuth).toBe(false);
    expect(store.getState().auth.userToken).toBeNull();
  });

  it("shows signup link on /login when unauthenticated", async () => {
    currentPath = "/login";
    renderWithStore(<Navbar />, {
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

    const links = await screen.findAllByRole("link");
    expect(links.some((l) => l.getAttribute("href") === "/signup")).toBe(true);
  });

  it("shows login link on /signup when unauthenticated", async () => {
    currentPath = "/signup";
    renderWithStore(<Navbar />, {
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

    const links = await screen.findAllByRole("link");
    expect(links.some((l) => l.getAttribute("href") === "/login")).toBe(true);
  });

  it("renders no auth action link on other paths when unauthenticated", async () => {
    currentPath = "/other";
    renderWithStore(<Navbar />, {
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

    const links = await screen.findAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", "/");
  });
});
