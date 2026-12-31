import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axios from "axios";
import AddPost from "./add-post";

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
  default: (props: { src: string; alt: string; className?: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={props.src} alt={props.alt} className={props.className} />
  ),
}));

const requestMock = vi.mocked(axios.request);

describe("AddPost", () => {
  beforeEach(() => {
    requestMock.mockReset();
    toastMock.mockReset();
    localStorage.clear();
  });

  it("disables submit when post text is empty or whitespace", async () => {
    const user = userEvent.setup();
    render(<AddPost />);
    const button = screen.getByRole("button", { name: "Post" });
    expect(button).toBeDisabled();

    await user.type(screen.getByPlaceholderText("What's on your mind?"), "   ");
    expect(button).toBeDisabled();
  });

  it("previews and removes selected image", async () => {
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:preview-1");
    render(<AddPost />);

    const file = new File(["img"], "photo.png", { type: "image/png" });
    const fileInput = document.getElementById("post-image") as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [file] } });

    expect(screen.getByAltText("Preview")).toHaveAttribute(
      "src",
      "blob:preview-1"
    );

    const buttons = screen.getAllByRole("button");
    fireEvent.click(buttons[0]);
    expect(screen.queryByAltText("Preview")).not.toBeInTheDocument();
  });

  it("submits post FormData with image and token, shows success toast, calls callback, and resets", async () => {
    const user = userEvent.setup();
    const onNewPostAdded = vi.fn();
    localStorage.setItem("token", "my-token");
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:preview-2");
    requestMock.mockResolvedValueOnce({ data: { message: "success" } });

    render(<AddPost onNewPostAdded={onNewPostAdded} />);

    const textarea = screen.getByPlaceholderText("What's on your mind?");
    await user.type(textarea, "New post body");

    const file = new File(["img"], "pic.png", { type: "image/png" });
    const fileInput = document.getElementById("post-image") as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [file] } });

    await user.click(screen.getByRole("button", { name: "Post" }));

    await waitFor(() => {
      expect(onNewPostAdded).toHaveBeenCalledTimes(1);
    });

    const callArg = requestMock.mock.calls[0][0] as {
      method: string;
      url: string;
      headers: { token: string | null };
      data: FormData;
    };
    expect(callArg.method).toBe("post");
    expect(callArg.url).toBe("https://linked-posts.routemisr.com/posts");
    expect(callArg.headers.token).toBe("my-token");
    expect(callArg.data.get("body")).toBe("New post body");
    expect(callArg.data.get("image")).toBe(file);

    expect(toastMock).toHaveBeenCalledWith({
      title: "Success",
      variant: "success",
      description: "Your post has been created successfully.",
    });
    expect(textarea).toHaveValue("");
    expect(screen.queryByAltText("Preview")).not.toBeInTheDocument();
  });

  it("shows error toast when submission fails", async () => {
    const user = userEvent.setup();
    requestMock.mockRejectedValueOnce(new Error("fail"));

    render(<AddPost />);
    await user.type(
      screen.getByPlaceholderText("What's on your mind?"),
      "Oops"
    );
    await user.click(screen.getByRole("button", { name: "Post" }));

    await waitFor(() => {
      expect(toastMock).toHaveBeenCalledWith({
        title: "Error",
        variant: "destructive",
        description: "An error occurred while creating your post.",
      });
    });
  });

  it("ignores non-success message without calling callback", async () => {
    const user = userEvent.setup();
    const onNewPostAdded = vi.fn();
    requestMock.mockResolvedValueOnce({ data: { message: "error" } });

    render(<AddPost onNewPostAdded={onNewPostAdded} />);
    await user.type(
      screen.getByPlaceholderText("What's on your mind?"),
      "Body only"
    );
    await user.click(screen.getByRole("button", { name: "Post" }));

    await waitFor(() => expect(requestMock).toHaveBeenCalledTimes(1));
    expect(onNewPostAdded).not.toHaveBeenCalled();
  });
});
