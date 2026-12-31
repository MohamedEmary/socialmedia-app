import { describe, expect, it, vi, beforeEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axios from "axios";
import CommentSection from "./comment-section";
import {
  mockComment,
  mockComment2,
  mockOtherUser,
  mockUser,
  renderWithStore,
} from "@/test/test-utils";

const toastMock = vi.fn();
const openPostMock = vi.fn();

vi.mock("axios", () => ({
  default: {
    request: vi.fn(),
  },
}));

vi.mock("@/hooks/use-toast", () => ({
  toast: (...args: unknown[]) => toastMock(...args),
}));

vi.mock("@/lib/utils", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/utils")>();
  return {
    ...actual,
    useHandleOpenPost: () => openPostMock,
  };
});

const requestMock = vi.mocked(axios.request);

describe("CommentSection", () => {
  beforeEach(() => {
    requestMock.mockReset();
    toastMock.mockReset();
    openPostMock.mockReset();
    localStorage.clear();
  });

  it("shows collapsed first comment and Show all comments button, and opens post on click", async () => {
    const user = userEvent.setup();
    renderWithStore(
      <CommentSection
        commentsArr={[mockComment, mockComment2]}
        showAllComments={false}
        postId="post-1"
        postCreatorId={mockUser._id || ""}
      />,
      {
        preloadedState: {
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
      }
    );

    expect(screen.getByText("2 comments")).toBeInTheDocument();
    expect(screen.getByText("First comment")).toBeInTheDocument();
    expect(screen.queryByText("Second comment")).not.toBeInTheDocument();

    await user.click(screen.getByText("2 comments"));
    await user.click(screen.getByRole("button", { name: "Show all comments" }));
    expect(openPostMock).toHaveBeenCalledTimes(2);
    expect(openPostMock).toHaveBeenCalledWith("post-1");
  });

  it("adds comments via button click and Enter, and ignores whitespace", async () => {
    const user = userEvent.setup();
    const addedComment = {
      ...mockComment,
      _id: "comment-3",
      content: "Brand new",
    };
    requestMock.mockResolvedValueOnce({
      data: { message: "success", comments: [addedComment] },
    });

    renderWithStore(
      <CommentSection
        commentsArr={[]}
        showAllComments={true}
        postId="post-1"
        postCreatorId={mockOtherUser._id || ""}
      />,
      {
        preloadedState: {
          auth: {
            userData: null,
            userToken: "tok",
            isAuth: true,
            isError: false,
            isLoading: false,
          },
        },
      }
    );

    const input = screen.getByPlaceholderText("Add a comment...");
    await user.type(input, "   ");
    await user.click(screen.getByRole("button", { name: "Send comment" }));
    expect(requestMock).not.toHaveBeenCalled();

    await user.clear(input);
    await user.type(input, "Brand new{Enter}");

    expect(await screen.findByText("Brand new")).toBeInTheDocument();
    expect(input).toHaveValue("");
  });

  it("edits a comment successfully, handles cancel, 30-char error, and generic error", async () => {
    const user = userEvent.setup();
    localStorage.setItem("token", "tok");
    requestMock.mockResolvedValueOnce({ data: { message: "success" } });

    renderWithStore(
      <CommentSection
        commentsArr={[mockComment, mockComment2]}
        showAllComments={true}
        postId="post-1"
        postCreatorId={mockUser._id || ""}
      />,
      {
        preloadedState: {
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
      }
    );

    // Only the comment owned by mockUser shows the options button.
    const optionButtons = screen.getAllByRole("button", {
      name: "Comment options",
    });
    expect(optionButtons).toHaveLength(1);

    await user.click(optionButtons[0]);
    await user.click(screen.getByText("Edit"));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByText("First comment")).toBeInTheDocument();

    await user.click(optionButtons[0]);
    await user.click(screen.getByText("Edit"));
    const editInput = screen.getByDisplayValue("First comment");
    await user.clear(editInput);
    await user.type(editInput, "Updated");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Updated")).toBeInTheDocument();
    expect(toastMock).toHaveBeenCalledWith({
      title: "Success",
      description: "Comment updated successfully",
      variant: "success",
    });

    requestMock.mockRejectedValueOnce({
      response: {
        data: {
          error: `"content" length must be less than or equal to 30 characters long`,
        },
      },
    });
    await user.click(screen.getByRole("button", { name: "Comment options" }));
    await user.click(screen.getByText("Edit"));
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => {
      expect(toastMock).toHaveBeenCalledWith({
        title: "Error",
        description: "Comment must be less than 30 characters long",
        variant: "destructive",
      });
    });

    requestMock.mockRejectedValueOnce({
      response: { data: { error: "other error" } },
    });
    await user.click(screen.getByRole("button", { name: "Comment options" }));
    await user.click(screen.getByText("Edit"));
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => {
      expect(toastMock).toHaveBeenCalledWith({
        title: "Error",
        description: "An error occurred while updating the comment",
        variant: "destructive",
      });
    });
  });

  it("deletes comment when post creator and handles delete error", async () => {
    const user = userEvent.setup();
    localStorage.setItem("token", "tok");
    requestMock.mockRejectedValueOnce(new Error("fail"));

    renderWithStore(
      <CommentSection
        commentsArr={[mockComment]}
        showAllComments={true}
        postId="post-1"
        postCreatorId={mockUser._id || ""}
      />,
      {
        preloadedState: {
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
      }
    );

    await user.click(screen.getByRole("button", { name: "Comment options" }));
    await user.click(screen.getByText("Delete"));
    await waitFor(() => {
      expect(toastMock).toHaveBeenCalledWith({
        title: "Error",
        description: "An error occurred while deleting the comment",
        variant: "destructive",
      });
    });
    expect(screen.getByText("First comment")).toBeInTheDocument();

    requestMock.mockResolvedValueOnce({ data: { message: "success" } });
    await user.click(screen.getByRole("button", { name: "Comment options" }));
    await user.click(screen.getByText("Delete"));
    await waitFor(() => {
      expect(screen.queryByText("First comment")).not.toBeInTheDocument();
    });
    expect(toastMock).toHaveBeenCalledWith({
      title: "Success",
      description: "Comment deleted successfully",
      variant: "success",
    });
  });

  it("hides Delete option when viewer is not the post creator", async () => {
    const user = userEvent.setup();
    renderWithStore(
      <CommentSection
        commentsArr={[mockComment]}
        showAllComments={true}
        postId="post-1"
        postCreatorId={mockOtherUser._id || ""}
      />,
      {
        preloadedState: {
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
      }
    );

    await user.click(screen.getByRole("button", { name: "Comment options" }));
    expect(screen.getByText("Edit")).toBeInTheDocument();
    expect(screen.queryByText("Delete")).not.toBeInTheDocument();
  });
});
