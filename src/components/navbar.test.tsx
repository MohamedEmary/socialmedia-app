import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api";
import { mockMyInfo, renderWithStore } from "@/test/test-utils";
import { Navbar } from "./navbar";

let currentPath = "/";

vi.mock("next/navigation", () => ({
  usePathname: () => currentPath,
}));

vi.mock("next/image", () => ({
  default: (props: { src: string | { src: string }; alt: string }) => (
    <img src={typeof props.src === "string" ? props.src : "logo.png"} alt={props.alt} />
  ),
}));

vi.mock("next-themes", () => ({
  useTheme: () => ({ setTheme: vi.fn<(theme: string) => void>() }),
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

const getMock = vi.mocked(api.get);

describe("Navbar", () => {
  beforeEach(() => {
    currentPath = "/";
    getMock.mockReset();
    getMock.mockResolvedValue({ data: mockMyInfo });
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
      expect(getMock).toHaveBeenCalledWith("/users/profile-data", {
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
    renderWithStore(<Navbar />);

    const link = await screen.findByRole("link", { name: "Sign up" });
    expect(link).toHaveAttribute("href", "/signup");
  });

  it("shows login link on /signup when unauthenticated", async () => {
    currentPath = "/signup";
    renderWithStore(<Navbar />);

    const link = await screen.findByRole("link", { name: "Log in" });
    expect(link).toHaveAttribute("href", "/login");
  });

  it("renders no auth action link on other paths when unauthenticated", async () => {
    currentPath = "/other";
    renderWithStore(<Navbar />);

    const links = await screen.findAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", "/");
  });
});
