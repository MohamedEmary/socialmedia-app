import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axios from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api";
import { renderWithStore } from "@/test/test-utils";
import Page from "./page";

const pushMock = vi.fn<(path: string) => void>();
const replaceMock = vi.fn<(path: string) => void>();
const toastMock = vi.fn<(arg: unknown) => void>();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: replaceMock }),
}));

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    api: {
      post: vi.fn(),
    },
  };
});

vi.mock("axios", async (importOriginal) => {
  const actual = await importOriginal<typeof import("axios")>();
  return {
    ...actual,
    default: {
      ...actual.default,
      post: vi.fn(),
      isAxiosError: actual.default.isAxiosError,
    },
  };
});

vi.mock("@/hooks/use-toast", () => ({
  toast: (...args: [unknown]) => toastMock(...args),
}));

const apiPostMock = vi.mocked(api.post);
const axiosPostMock = vi.mocked(axios.post);

describe("Login page", () => {
  beforeEach(() => {
    pushMock.mockClear();
    replaceMock.mockClear();
    toastMock.mockClear();
    apiPostMock.mockReset();
    axiosPostMock.mockReset();
    localStorage.clear();
  });

  it("redirects to / when already authenticated", () => {
    renderWithStore(<Page />, {
      preloadedState: {
        auth: {
          userData: null,
          userToken: "tok",
          isAuth: true,
          isError: false,
          isLoading: false,
        },
      },
    });
    expect(replaceMock).toHaveBeenCalledWith("/");
  });

  it("shows validation errors for invalid or empty inputs", async () => {
    const user = userEvent.setup();
    renderWithStore(<Page />);

    const emailInput = screen.getByLabelText("Email");
    const passwordInput = screen.getByLabelText("Password");

    await user.type(emailInput, "bad-email");
    await user.tab();
    expect(await screen.findByText("Invalid Email Address")).toBeInTheDocument();

    await user.clear(emailInput);
    await user.click(passwordInput);
    await user.tab();
    expect(await screen.findByText("Email is required")).toBeInTheDocument();
    expect(await screen.findByText("Password is required")).toBeInTheDocument();
  });

  it("logs in on valid form submit and navigates to /", async () => {
    const user = userEvent.setup();
    apiPostMock.mockResolvedValueOnce({
      data: { message: "success", token: "jwt-ok" },
    });
    renderWithStore(<Page />);

    await user.type(screen.getByLabelText("Email"), "alice@example.com");
    await user.type(screen.getByLabelText("Password"), "test-password");
    await user.click(screen.getByRole("button", { name: "Login" }));

    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/"));
    expect(apiPostMock).toHaveBeenCalledWith("/users/signin", {
      email: "alice@example.com",
      password: "test-password",
    });
  });

  it("shows destructive toast on failed login", async () => {
    const user = userEvent.setup();
    apiPostMock.mockRejectedValueOnce(new Error("incorrect email or password"));
    renderWithStore(<Page />);

    await user.type(screen.getByLabelText("Email"), "alice@example.com");
    await user.type(screen.getByLabelText("Password"), "wrong");
    await user.click(screen.getByRole("button", { name: "Login" }));

    await waitFor(() => {
      expect(toastMock).toHaveBeenCalledWith({
        variant: "destructive",
        title: "Error",
        description: "incorrect email or password",
      });
    });
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("calls /api/demo-login via Demo Login button and shows error on failure", async () => {
    const user = userEvent.setup();
    let resolveRequest!: (value: unknown) => void;
    axiosPostMock.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveRequest = resolve;
      }) as never
    );

    renderWithStore(<Page />);
    const demoButton = screen.getByRole("button", { name: "Demo Login" });
    await user.click(demoButton);

    expect(demoButton).toBeDisabled();
    expect(axiosPostMock).toHaveBeenCalledWith("/api/demo-login");

    resolveRequest({ data: { message: "success", token: "demo-tok" } });
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/"));

    axiosPostMock.mockRejectedValueOnce(new Error("Demo login is not configured"));
    await user.click(screen.getByRole("button", { name: "Demo Login" }));
    await waitFor(() => {
      expect(toastMock).toHaveBeenCalledWith({
        variant: "destructive",
        title: "Error",
        description: "Demo login is not configured",
      });
    });
  });
});
