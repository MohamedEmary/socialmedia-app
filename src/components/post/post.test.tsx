import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axios from "axios";
import Post from "./post";
import { mockPost, mockUser, renderWithStore } from "@/test/test-utils";

const toastMock = vi.fn();

vi.mock("axios", () => ({
  default: {
    request: vi.fn(),
  },
}));

vi.mock("@/hooks/use-toast", () => ({
  toast: (...args: unknown[]) => toastMock(...args),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("next/image", () => ({
  default: (props: { src: string; alt: string; className?: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={props.src} alt={props.alt} className={props.className} />
  ),
}));

const requestMock = vi.mocked(axios.request);

describe("Post", () => {
  beforeEach(() => {
    requestMock.mockReset();
    toastMock.mockReset();
  });

  it("edits a post with a new image, updates content, and shows success toast", async () => {
    const user = userEvent.setup();
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:updated-img");
    requestMock.mockResolvedValueOnce({ data: { message: "success" } });

    renderWithStore(<Post post={mockPost} />, {
      preloadedState: {
        auth: {
          userData: null,
          userToken: "post-tok",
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
          myInfo: null,
          myId: mockUser._id,
        },
      },
    });

    await user.click(screen.getByRole("button", { name: "Post options" }));
    await user.click(screen.getByText("Edit"));

    const textarea = screen.getByDisplayValue(/Hello world/);
    await user.clear(textarea);
    await user.type(textarea, "Updated body");

    const fileInput = document.querySelector(
      'input[type="file"]'
    ) as HTMLInputElement;
    const file = new File(["new"], "updated.png", { type: "image/png" });
    fireEvent.change(fileInput, { target: { files: [file] } });

    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Updated body")).toBeInTheDocument();
    expect(screen.getByAltText("Updated body")).toHaveAttribute(
      "src",
      "blob:updated-img"
    );

    const callArg = requestMock.mock.calls[0][0] as {
      method: string;
      url: string;
      headers: { token: string | null };
      data: FormData;
    };
    expect(callArg.method).toBe("put");
    expect(callArg.url).toBe("https://linked-posts.routemisr.com/posts/post-1");
    expect(callArg.headers.token).toBe("post-tok");
    expect(callArg.data.get("body")).toBe("Updated body");
    expect(callArg.data.get("image")).toBe(file);

    expect(toastMock).toHaveBeenCalledWith({
      title: "Success",
      description: "Post updated successfully",
      variant: "success",
    });
  });

  it("handles edit cancel and update request error", async () => {
    const user = userEvent.setup();
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const err = new Error("update failed");
    requestMock.mockRejectedValueOnce(err);

    renderWithStore(<Post post={{ ...mockPost, image: null }} />, {
      preloadedState: {
        auth: {
          userData: null,
          userToken: "post-tok",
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
          myInfo: null,
          myId: mockUser._id,
        },
      },
    });

    await user.click(screen.getByRole("button", { name: "Post options" }));
    await user.click(screen.getByText("Edit"));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByText(/Hello world/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Post options" }));
    await user.click(screen.getByText("Edit"));
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(logSpy).toHaveBeenCalledWith(err));
    logSpy.mockRestore();
  });
});
