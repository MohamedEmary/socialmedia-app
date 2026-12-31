import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api";
import { mockOtherUser, mockUser, renderWithStore } from "@/test/test-utils";
import PostHeader from "./post-header";

const toastMock = vi.fn<(arg: unknown) => void>();
const openPostMock = vi.fn<(postId: string) => void>();

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    api: {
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

const deleteMock = vi.mocked(api.delete);

describe("PostHeader", () => {
  beforeEach(() => {
    deleteMock.mockReset();
    toastMock.mockReset();
    openPostMock.mockReset();
  });

  it("renders author, formatted date, and opens post on date button click", async () => {
    const user = userEvent.setup();
    renderWithStore(
      <PostHeader
        user={mockOtherUser}
        createdAt="2024-10-19T12:00:00.000Z"
        postId="post-99"
        onEdit={vi.fn<() => void>()}
        onDelete={vi.fn<() => void>()}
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
    await user.click(screen.getByRole("button", { name: "October 19, 2024" }));
    expect(openPostMock).toHaveBeenCalledWith("post-99");
    expect(screen.queryByRole("button", { name: "Post options" })).not.toBeInTheDocument();
  });

  it("handles owner Edit and Delete success", async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn<() => void>();
    const onDelete = vi.fn<() => void>();
    deleteMock.mockResolvedValueOnce({ data: { message: "success" } });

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
          auth: {
            userData: null,
            userToken: "del-tok",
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
      }
    );

    await user.click(screen.getByRole("button", { name: "Post options" }));
    await user.click(screen.getByText("Edit"));
    expect(onEdit).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Post options" }));
    await user.click(screen.getByText("Delete"));

    await waitFor(() => expect(onDelete).toHaveBeenCalledTimes(1));
    expect(deleteMock).toHaveBeenCalledWith("/posts/post-1", {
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
    const onDelete = vi.fn<() => void>();
    deleteMock.mockRejectedValueOnce(new Error("An error occurred while deleting the post"));

    renderWithStore(
      <PostHeader
        user={mockUser}
        createdAt="2024-10-19T12:00:00.000Z"
        postId="post-1"
        onEdit={vi.fn<() => void>()}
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
        onEdit={vi.fn<() => void>()}
        onDelete={vi.fn<() => void>()}
      />
    );
    expect(screen.getByRole("button", { name: "October 19, 2024" })).toBeInTheDocument();
  });
});
