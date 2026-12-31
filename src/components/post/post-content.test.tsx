import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PostContent from "./post-content";

vi.mock("next/image", () => ({
  default: (props: { src: string; alt: string; className?: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={props.src} alt={props.alt} className={props.className} />
  ),
}));

describe("PostContent", () => {
  it("renders multiline body and optional image in view mode", () => {
    const { rerender } = render(
      <PostContent
        body={"Line 1\nLine 2"}
        image="https://example.com/post.png"
        editing={false}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    expect(screen.getByText(/Line 1/)).toBeInTheDocument();
    expect(screen.getByText(/Line 2/)).toBeInTheDocument();
    expect(screen.getByAltText(/Line 1\s+Line 2/)).toHaveAttribute(
      "src",
      "https://example.com/post.png"
    );

    rerender(
      <PostContent
        body="Text only"
        image={null}
        editing={false}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("supports editing text, selecting a new image, cancelling, and saving", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const onCancel = vi.fn();

    render(
      <PostContent
        body="Original"
        image="https://example.com/current.png"
        editing={true}
        onSave={onSave}
        onCancel={onCancel}
      />
    );

    expect(screen.getByAltText("Current post image")).toBeInTheDocument();

    const textarea = screen.getByRole("textbox");
    await user.clear(textarea);
    await user.type(textarea, "Edited body");

    await user.click(screen.getByRole("button", { name: "Change Image" }));
    const fileInput = document.querySelector(
      'input[type="file"]'
    ) as HTMLInputElement;
    const file = new File(["img"], "next.png", { type: "image/png" });
    fireEvent.change(fileInput, { target: { files: [file] } });

    expect(screen.getByText("New image selected")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave).toHaveBeenCalledWith("Edited body", file);
  });
});
