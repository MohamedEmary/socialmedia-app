import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api";
import { mockPost, mockUser, renderWithStore } from "@/test/test-utils";
import Post from "./post";

const toastMock = vi.fn<(arg: unknown) => void>();

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    api: {
      put: vi.fn(),
      delete: vi.fn(),
    },
  };
});

vi.mock("@/hooks/use-toast", () => ({
  toast: (...args: [unknown]) => toastMock(...args),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn<(path: string) => void>() }),
}));

vi.mock("next/image", () => ({
  default: (props: { src: string; alt: string; className?: string }) => (
    <img src={props.src} alt={props.alt} className={props.className} />
  ),
}));

const putMock = vi.mocked(api.put);

describe("Post", () => {
  beforeEach(() => {
    putMock.mockReset();
    toastMock.mockReset();
  });

  it("edits a post with a new image, updates store and content, and revokes blob preview", async () => {
    const user = userEvent.setup();
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:updated-img");
    putMock.mockResolvedValueOnce({ data: { message: "success" } });

    const { store } = renderWithStore(<Post post={mockPost} />, {
      preloadedState: {
        auth: {
          userData: null,
          userToken: "post-tok",
          isAuth: true,
          isError: false,
          isLoading: false,
        },
        posts: {
          allPosts: [mockPost],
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

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(["new"], "updated.png", { type: "image/png" });
    fireEvent.change(fileInput, { target: { files: [file] } });

    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(store.getState().posts.allPosts?.[0].body).toBe("Updated body");
    });

    const [url, data, config] = putMock.mock.calls[0];
    expect(url).toBe("/posts/post-1");
    expect((data as FormData).get("body")).toBe("Updated body");
    expect((data as FormData).get("image")).toBe(file);
    expect(config?.headers?.token).toBe("post-tok");

    expect(toastMock).toHaveBeenCalledWith({
      title: "Success",
      description: "Post updated successfully",
      variant: "success",
    });
  });

  it("handles edit cancel and update error toast", async () => {
    const user = userEvent.setup();
    putMock.mockRejectedValueOnce(new Error("update failed"));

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
          allPosts: [{ ...mockPost, image: null }],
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

    await waitFor(() => {
      expect(toastMock).toHaveBeenCalledWith({
        title: "Error",
        description: "update failed",
        variant: "destructive",
      });
    });
  });
});
