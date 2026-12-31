import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import axios from "axios";
import ProfileImage from "./profile-image";
import { mockMyInfo, renderWithStore } from "@/test/test-utils";

const toastMock = vi.fn();

vi.mock("axios", () => ({
  default: {
    request: vi.fn(),
  },
}));

vi.mock("@/hooks/use-toast", () => ({
  toast: (...args: unknown[]) => toastMock(...args),
}));

vi.mock("next/image", () => ({
  default: (props: { src: string; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={props.src} alt={props.alt} />
  ),
}));

const requestMock = vi.mocked(axios.request);

describe("ProfileImage", () => {
  beforeEach(() => {
    requestMock.mockReset();
    toastMock.mockReset();
    localStorage.clear();
  });

  it("renders image and toggles upload overlay opacity on hover", () => {
    const { container } = renderWithStore(
      <ProfileImage src="https://example.com/p.png" alt="Alice" />
    );
    expect(screen.getByAltText("Alice")).toHaveAttribute(
      "src",
      "https://example.com/p.png"
    );

    const wrapper = container.firstChild as HTMLElement;
    const label = container.querySelector("label") as HTMLElement;
    expect(label.className).toContain("opacity-0");

    fireEvent.mouseEnter(wrapper);
    expect(label.className).toContain("opacity-100");

    fireEvent.mouseLeave(wrapper);
    expect(label.className).toContain("opacity-0");
  });

  it("uploads selected photo, shows success toast, and dispatches getMyData", async () => {
    localStorage.setItem("token", "upload-tok");
    requestMock
      .mockResolvedValueOnce({ data: { message: "success" } })
      .mockResolvedValueOnce({ data: mockMyInfo });

    renderWithStore(
      <ProfileImage src="https://example.com/p.png" alt="Alice" />,
      {
        preloadedState: {
          auth: {
            userData: null,
            userToken: "upload-tok",
            isAuth: true,
            isError: false,
            isLoading: false,
          },
        },
      }
    );

    const file = new File(["avatar"], "avatar.png", { type: "image/png" });
    const input = document.getElementById(
      "profile-image-upload"
    ) as HTMLInputElement;
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect(toastMock).toHaveBeenCalledWith({
        title: "Success",
        variant: "success",
        description: "Profile photo updated successfully",
      });
    });

    const uploadCall = requestMock.mock.calls[0][0] as {
      method: string;
      url: string;
      headers: { token: string | null };
      data: FormData;
    };
    expect(uploadCall.method).toBe("put");
    expect(uploadCall.url).toBe(
      "https://linked-posts.routemisr.com/users/upload-photo"
    );
    expect(uploadCall.headers.token).toBe("upload-tok");
    expect(uploadCall.data.get("photo")).toBe(file);

    await waitFor(() => expect(requestMock).toHaveBeenCalledTimes(2));
  });

  it("shows error toast when photo upload fails", async () => {
    requestMock.mockRejectedValueOnce(new Error("upload failed"));
    renderWithStore(
      <ProfileImage src="https://example.com/p.png" alt="Alice" />
    );

    const file = new File(["avatar"], "avatar.png", { type: "image/png" });
    const input = document.getElementById(
      "profile-image-upload"
    ) as HTMLInputElement;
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
