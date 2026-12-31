import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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

vi.mock("@/hooks/use-toast", () => ({
  toast: (...args: [unknown]) => toastMock(...args),
}));

const apiPostMock = vi.mocked(api.post);

describe("Signup page", () => {
  beforeEach(() => {
    pushMock.mockClear();
    replaceMock.mockClear();
    toastMock.mockClear();
    apiPostMock.mockReset();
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

  it("shows validation errors for invalid signup fields", async () => {
    const user = userEvent.setup();
    renderWithStore(<Page />);

    const nameInput = screen.getByLabelText("Name");
    const emailInput = screen.getByLabelText("Email");
    const passwordInput = screen.getByLabelText("Password");
    const rePasswordInput = screen.getByLabelText("Confirm Password");
    const dobInput = document.getElementById("dateOfBirth") as HTMLInputElement;

    await user.click(nameInput);
    await user.type(emailInput, "invalid");
    await user.type(passwordInput, "weak");
    await user.type(rePasswordInput, "mismatch");
    fireEvent.change(dobInput, { target: { value: "2026-01-01" } });
    fireEvent.blur(dobInput);
    await user.tab();

    expect(await screen.findByText("Name is required")).toBeInTheDocument();
    expect(await screen.findByText("Invalid Email Address")).toBeInTheDocument();
    expect(
      await screen.findByText(/Password must contain at least 8 characters/)
    ).toBeInTheDocument();
    expect(await screen.findByText("Passwords must match")).toBeInTheDocument();
    expect(await screen.findByText("You must be at least 13 years old")).toBeInTheDocument();
  });

  it("reformats DOB to MM-DD-YYYY, calls signup, shows toast, and navigates to /login", async () => {
    const user = userEvent.setup();
    apiPostMock.mockResolvedValueOnce({ data: { message: "success" } });
    renderWithStore(<Page />);

    await user.type(screen.getByLabelText("Name"), "Alice Example");
    await user.type(screen.getByLabelText("Email"), "alice@example.com");
    await user.type(screen.getByLabelText("Password"), "Strong1!");
    await user.type(screen.getByLabelText("Confirm Password"), "Strong1!");
    fireEvent.change(document.getElementById("dateOfBirth")!, {
      target: { value: "2000-05-15" },
    });
    await user.click(screen.getByLabelText("Female"));
    await user.click(screen.getByRole("button", { name: "Register" }));

    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/login"));
    expect(apiPostMock).toHaveBeenCalledWith("/users/signup", {
      name: "Alice Example",
      email: "alice@example.com",
      password: "Strong1!",
      rePassword: "Strong1!",
      dateOfBirth: "05-15-2000",
      gender: "female",
    });
    expect(toastMock).toHaveBeenCalledWith({
      variant: "success",
      title: "Success",
      description: "account created successfully! please login",
    });
  });

  it("shows error toast when signup fails", async () => {
    const user = userEvent.setup();
    apiPostMock.mockRejectedValueOnce(new Error("Something went wrong! please try again"));
    renderWithStore(<Page />);

    await user.type(screen.getByLabelText("Name"), "Alice Example");
    await user.type(screen.getByLabelText("Email"), "alice@example.com");
    await user.type(screen.getByLabelText("Password"), "Strong1!");
    await user.type(screen.getByLabelText("Confirm Password"), "Strong1!");
    fireEvent.change(document.getElementById("dateOfBirth")!, {
      target: { value: "2000-05-15" },
    });
    await user.click(screen.getByLabelText("Male"));
    await user.click(screen.getByRole("button", { name: "Register" }));

    await waitFor(() => {
      expect(toastMock).toHaveBeenCalledWith({
        variant: "destructive",
        title: "Error",
        description: "Something went wrong! please try again",
      });
    });
    expect(pushMock).not.toHaveBeenCalled();
  });
});
