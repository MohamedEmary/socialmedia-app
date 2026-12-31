import { describe, expect, it, vi, beforeEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axios from "axios";
import Page from "./page";
import { renderWithStore } from "@/test/test-utils";

const pushMock = vi.fn();
const replaceMock = vi.fn();
const toastMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: replaceMock }),
}));

vi.mock("axios", () => ({
  default: {
    request: vi.fn(),
  },
}));

vi.mock("@/hooks/use-toast", () => ({
  toast: (...args: unknown[]) => toastMock(...args),
}));

const requestMock = vi.mocked(axios.request);

describe("Login page", () => {
  beforeEach(() => {
    pushMock.mockClear();
    replaceMock.mockClear();
    toastMock.mockClear();
    requestMock.mockReset();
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
    expect(
      await screen.findByText("Invalid Email Address")
    ).toBeInTheDocument();

    await user.clear(emailInput);
    await user.click(passwordInput);
    await user.tab();
    expect(await screen.findByText("Email is required")).toBeInTheDocument();
    expect(await screen.findByText("Password is required")).toBeInTheDocument();
  });

  it("logs in on valid form submit and navigates to /", async () => {
    const user = userEvent.setup();
    requestMock.mockResolvedValueOnce({
      data: { message: "success", token: "jwt-ok" },
    });
    renderWithStore(<Page />);

    await user.type(screen.getByLabelText("Email"), "alice@example.com");
    await user.type(screen.getByLabelText("Password"), "test-password");
    await user.click(screen.getByRole("button", { name: "Login" }));

    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/"));
    expect(requestMock).toHaveBeenCalledWith({
      method: "post",
      url: "https://linked-posts.routemisr.com/users/signin",
      headers: { "Content-Type": "application/json" },
      data: { email: "alice@example.com", password: "test-password" },
    });
  });

  it("shows destructive toast on failed login", async () => {
    const user = userEvent.setup();
    requestMock.mockResolvedValueOnce({ data: { message: "failed" } });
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

  it("triggers login request and loading state via Demo Login button", async () => {
    const user = userEvent.setup();
    let resolveRequest!: (value: unknown) => void;
    requestMock.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveRequest = resolve;
      }) as never
    );

    renderWithStore(<Page />);
    const demoButton = screen.getByRole("button", { name: "Demo Login" });
    await user.click(demoButton);

    expect(demoButton).toBeDisabled();
    expect(requestMock).toHaveBeenCalledTimes(1);
    const callArg = requestMock.mock.calls[0][0] as {
      method: string;
      url: string;
      data: { email: string; password: string };
    };
    expect(callArg.method).toBe("post");
    expect(callArg.url).toBe("https://linked-posts.routemisr.com/users/signin");
    expect(callArg.data.email).toBeTruthy();
    expect(callArg.data.password).toBeTruthy();

    resolveRequest({ data: { message: "success", token: "demo-tok" } });
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/"));
  });
});
