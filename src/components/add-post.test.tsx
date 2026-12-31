import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api";
import { renderWithStore } from "@/test/test-utils";
import AddPost from "./add-post";

const toastMock = vi.fn<(arg: unknown) => void>();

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

vi.mock("next/image", () => ({
  default: (props: { src: string; alt: string; className?: string }) => (
    <img src={props.src} alt={props.alt} className={props.className} />
  ),
}));

const postMock = vi.mocked(api.post);

describe("AddPost", () => {
  beforeEach(() => {
    postMock.mockReset();
    toastMock.mockReset();
  });

  it("disables submit when post text is empty or whitespace", async () => {
    const user = userEvent.setup();
    renderWithStore(<AddPost />);
    const button = screen.getByRole("button", { name: "Post" });
    expect(button).toBeDisabled();

    await user.type(screen.getByPlaceholderText("What's on your mind?"), "   ");
    expect(button).toBeDisabled();
  });

  it("previews, removes selected image, and revokes object URL", () => {
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:preview-1");
    const revokeSpy = vi.spyOn(URL, "revokeObjectURL");

    renderWithStore(<AddPost />);

    const file = new File(["img"], "photo.png", { type: "image/png" });
    const fileInput = document.getElementById("post-image") as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [file] } });

    expect(screen.getByAltText("Preview")).toHaveAttribute("src", "blob:preview-1");

    fireEvent.click(screen.getByRole("button", { name: "Remove image" }));
    expect(screen.queryByAltText("Preview")).not.toBeInTheDocument();
    expect(revokeSpy).toHaveBeenCalledWith("blob:preview-1");
  });

  it("submits post FormData with image, shows success toast, calls callback, and resets", async () => {
    const user = userEvent.setup();
    const onNewPostAdded = vi.fn<() => void>();
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:preview-2");
    const revokeSpy = vi.spyOn(URL, "revokeObjectURL");
    postMock.mockResolvedValueOnce({ data: { message: "success" } });

    renderWithStore(<AddPost onNewPostAdded={onNewPostAdded} />, {
      preloadedState: {
        auth: {
          userData: null,
          userToken: "my-token",
          isAuth: true,
          isError: false,
          isLoading: false,
        },
      },
    });

    const textarea = screen.getByPlaceholderText("What's on your mind?");
    await user.type(textarea, "New post body");

    const file = new File(["img"], "pic.png", { type: "image/png" });
    const fileInput = document.getElementById("post-image") as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [file] } });

    await user.click(screen.getByRole("button", { name: "Post" }));

    await waitFor(() => {
      expect(onNewPostAdded).toHaveBeenCalledTimes(1);
    });

    const [url, data, config] = postMock.mock.calls[0];
    expect(url).toBe("/posts");
    expect((data as FormData).get("body")).toBe("New post body");
    expect((data as FormData).get("image")).toBe(file);
    expect(config?.headers?.token).toBe("my-token");

    expect(toastMock).toHaveBeenCalledWith({
      title: "Success",
      variant: "success",
      description: "Your post has been created successfully.",
    });
    expect(textarea).toHaveValue("");
    expect(revokeSpy).toHaveBeenCalledWith("blob:preview-2");
  });

  it("shows error toast when submission fails", async () => {
    const user = userEvent.setup();
    postMock.mockRejectedValueOnce(new Error("An error occurred while creating your post."));

    renderWithStore(<AddPost />);
    await user.type(screen.getByPlaceholderText("What's on your mind?"), "Oops");
    await user.click(screen.getByRole("button", { name: "Post" }));

    await waitFor(() => {
      expect(toastMock).toHaveBeenCalledWith({
        title: "Error",
        variant: "destructive",
        description: "An error occurred while creating your post.",
      });
    });
  });
});
