import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError, AxiosHeaders } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api";
import {
  mockComment,
  mockComment2,
  mockOtherUser,
  mockPost,
  mockUser,
  renderWithStore,
} from "@/test/test-utils";
import CommentSection from "./comment-section";

const toastMock = vi.fn<(arg: unknown) => void>();
const openPostMock = vi.fn<(postId: string) => void>();

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    api: {
      post: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
    },
  };
});

vi.mock("@/hooks/use-toast", () => ({
  toast: (...args: [unknown]) => toastMock(...args),
}));

vi.mock("@/lib/utils", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/utils")>();
  return {
    ...actual,
    useHandleOpenPost: () => openPostMock,
  };
});

const postMock = vi.mocked(api.post);
const putMock = vi.mocked(api.put);
const deleteMock = vi.mocked(api.delete);

describe("CommentSection", () => {
  beforeEach(() => {
    postMock.mockReset();
    putMock.mockReset();
    deleteMock.mockReset();
    toastMock.mockReset();
    openPostMock.mockReset();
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

    await user.click(screen.getByRole("button", { name: "2 comments" }));
    await user.click(screen.getByRole("button", { name: "Show all comments" }));
    expect(openPostMock).toHaveBeenCalledTimes(2);
    expect(openPostMock).toHaveBeenCalledWith("post-1");
  });

  it("dispatches addComment via Enter and ignores whitespace, showing toast on error", async () => {
    const user = userEvent.setup();
    const addedComment = { ...mockComment, _id: "comment-3", content: "Brand new" };
    postMock.mockResolvedValueOnce({
      data: { message: "success", comments: [addedComment] },
    });

    const { store } = renderWithStore(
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
          posts: {
            allPosts: [{ ...mockPost, comments: [] }],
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

    const input = screen.getByPlaceholderText("Add a comment...");
    await user.type(input, "   ");
    await user.click(screen.getByRole("button", { name: "Send comment" }));
    expect(postMock).not.toHaveBeenCalled();

    await user.clear(input);
    await user.type(input, "Brand new{Enter}");

    await waitFor(() => {
      expect(store.getState().posts.allPosts?.[0].comments).toHaveLength(1);
    });
    expect(input).toHaveValue("");

    postMock.mockRejectedValueOnce(new Error("add failed"));
    await user.type(input, "Oops{Enter}");
    await waitFor(() => {
      expect(toastMock).toHaveBeenCalledWith({
        title: "Error",
        description: "add failed",
        variant: "destructive",
      });
    });
  });

  it("edits a comment and handles cancel, 30-char error, and generic error", async () => {
    const user = userEvent.setup();
    putMock.mockResolvedValueOnce({ data: { message: "success" } });

    const { store } = renderWithStore(
      <CommentSection
        commentsArr={[mockComment, mockComment2]}
        showAllComments={true}
        postId="post-1"
        postCreatorId={mockUser._id || ""}
      />,
      {
        preloadedState: {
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
      }
    );

    const optionButtons = screen.getAllByRole("button", { name: "Comment options" });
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

    await waitFor(() => {
      expect(store.getState().posts.allPosts?.[0].comments[0].content).toBe("Updated");
    });
    expect(toastMock).toHaveBeenCalledWith({
      title: "Success",
      description: "Comment updated successfully",
      variant: "success",
    });

    putMock.mockRejectedValueOnce(
      new AxiosError("Bad Request", "ERR_BAD_REQUEST", undefined, undefined, {
        status: 400,
        statusText: "Bad Request",
        data: { error: `"content" length must be less than or equal to 30 characters long` },
        headers: {},
        config: { headers: new AxiosHeaders() },
      })
    );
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

    putMock.mockRejectedValueOnce(new Error("other error"));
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
    deleteMock.mockRejectedValueOnce(new Error("An error occurred while deleting the comment"));

    const { store } = renderWithStore(
      <CommentSection
        commentsArr={[mockComment]}
        showAllComments={true}
        postId="post-1"
        postCreatorId={mockUser._id || ""}
      />,
      {
        preloadedState: {
          posts: {
            allPosts: [{ ...mockPost, comments: [mockComment] }],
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

    deleteMock.mockResolvedValueOnce({ data: { message: "success" } });
    await user.click(screen.getByRole("button", { name: "Comment options" }));
    await user.click(screen.getByText("Delete"));
    await waitFor(() => {
      expect(store.getState().posts.allPosts?.[0].comments).toHaveLength(0);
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
