import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api";
import { mockMyInfo, renderWithStore } from "@/test/test-utils";
import ProfileImage from "./profile-image";

const toastMock = vi.fn<(arg: unknown) => void>();

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    api: {
      get: vi.fn(),
      put: vi.fn(),
    },
  };
});

vi.mock("@/hooks/use-toast", () => ({
  toast: (...args: [unknown]) => toastMock(...args),
}));

vi.mock("next/image", () => ({
  default: (props: { src: string; alt: string }) => <img src={props.src} alt={props.alt} />,
}));

const getMock = vi.mocked(api.get);
const putMock = vi.mocked(api.put);

describe("ProfileImage", () => {
  beforeEach(() => {
    getMock.mockReset();
    putMock.mockReset();
    toastMock.mockReset();
  });

  it("renders placeholder when src is empty and toggles hover overlay", () => {
    const { container } = renderWithStore(<ProfileImage src="" alt="Alice" />);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();

    const wrapper = container.firstChild as HTMLElement;
    const label = container.querySelector("label") as HTMLElement;
    expect(label.className).toContain("opacity-0");

    fireEvent.mouseEnter(wrapper);
    expect(label.className).toContain("opacity-100");

    fireEvent.mouseLeave(wrapper);
    expect(label.className).toContain("opacity-0");
  });

  it("uploads selected photo, shows success toast, and dispatches getMyData", async () => {
    putMock.mockResolvedValueOnce({ data: { message: "success" } });
    getMock.mockResolvedValueOnce({ data: mockMyInfo });

    renderWithStore(<ProfileImage src="https://example.com/p.png" alt="Alice" />, {
      preloadedState: {
        auth: {
          userData: null,
          userToken: "upload-tok",
          isAuth: true,
          isError: false,
          isLoading: false,
        },
      },
    });

    const file = new File(["avatar"], "avatar.png", { type: "image/png" });
    const input = document.getElementById("profile-image-upload") as HTMLInputElement;
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect(toastMock).toHaveBeenCalledWith({
        title: "Success",
        variant: "success",
        description: "Profile photo updated successfully",
      });
    });

    const [url, data, config] = putMock.mock.calls[0];
    expect(url).toBe("/users/upload-photo");
    expect((data as FormData).get("photo")).toBe(file);
    expect(config?.headers?.token).toBe("upload-tok");
    await waitFor(() => expect(getMock).toHaveBeenCalledTimes(1));
  });

  it("shows error toast when photo upload fails", async () => {
    putMock.mockRejectedValueOnce(new Error("Something went wrong! please try again"));
    renderWithStore(<ProfileImage src="https://example.com/p.png" alt="Alice" />);

    const file = new File(["avatar"], "avatar.png", { type: "image/png" });
    const input = document.getElementById("profile-image-upload") as HTMLInputElement;
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect(toastMock).toHaveBeenCalledWith({
        title: "Error",
        variant: "destructive",
        description: "Something went wrong! please try again",
      });
    });
  });
});
