import { describe, expect, it, vi, beforeEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axios from "axios";
import PostHeader from "./post-header";
import { mockOtherUser, mockUser, renderWithStore } from "@/test/test-utils";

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

describe("PostHeader", () => {
  beforeEach(() => {
    requestMock.mockReset();
    toastMock.mockReset();
    openPostMock.mockReset();
    localStorage.clear();
  });

  it("renders author, formatted date, and opens post on date click", async () => {
    const user = userEvent.setup();
    renderWithStore(
      <PostHeader
        user={mockOtherUser}
        createdAt="2024-10-19T12:00:00.000Z"
        postId="post-99"
        onEdit={vi.fn()}
        onDelete={vi.fn()}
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

    expect(screen.getByText("Bob Example")).toBeInTheDocument();
    await user.click(screen.getByText("October 19, 2024"));
    expect(openPostMock).toHaveBeenCalledWith("post-99");
    expect(
      screen.queryByRole("button", { name: "Post options" })
    ).not.toBeInTheDocument();
  });

  it("handles owner Edit and Delete success", async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    localStorage.setItem("token", "del-tok");
    requestMock.mockResolvedValueOnce({ data: { message: "success" } });

    renderWithStore(
      <PostHeader
        user={mockUser}
        createdAt="2024-10-19T12:00:00.000Z"
        postId="post-1"
        onEdit={onEdit}
        onDelete={onDelete}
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

    await user.click(screen.getByRole("button", { name: "Post options" }));
    await user.click(screen.getByText("Edit"));
    expect(onEdit).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Post options" }));
    await user.click(screen.getByText("Delete"));

    await waitFor(() => expect(onDelete).toHaveBeenCalledTimes(1));
    expect(requestMock).toHaveBeenCalledWith({
      method: "delete",
      url: "https://linked-posts.routemisr.com/posts/post-1",
      headers: { token: "del-tok" },
    });
    expect(toastMock).toHaveBeenCalledWith({
      title: "Success",
      description: "Post deleted successfully",
      variant: "success",
    });
  });

  it("shows error toast when post deletion fails", async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn();
    requestMock.mockRejectedValueOnce(new Error("fail"));

    renderWithStore(
      <PostHeader
        user={mockUser}
        createdAt="2024-10-19T12:00:00.000Z"
        postId="post-1"
        onEdit={vi.fn()}
        onDelete={onDelete}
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

    await user.click(screen.getByRole("button", { name: "Post options" }));
    await user.click(screen.getByText("Delete"));

    await waitFor(() => {
      expect(toastMock).toHaveBeenCalledWith({
        title: "Error",
        description: "An error occurred while deleting the post",
        variant: "destructive",
      });
    });
    expect(onDelete).not.toHaveBeenCalled();
  });

  it("handles missing user name and photo safely", () => {
    renderWithStore(
      <PostHeader
        user={{ _id: "u", name: null, photo: null }}
        createdAt="2024-10-19T12:00:00.000Z"
        postId="post-1"
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />
    );
    expect(screen.getByText("October 19, 2024")).toBeInTheDocument();
  });
});
