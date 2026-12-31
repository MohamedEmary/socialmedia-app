import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api";
import { createTestStore, mockComment, mockMyInfo, mockPost } from "@/test/test-utils";
import postsReducer, {
  addComment,
  createPost,
  deleteComment,
  deletePost,
  getMyData,
  getMyPosts,
  getPosts,
  getSinglePost,
  resetSinglePost,
  updateComment,
  updatePost,
  uploadProfilePhoto,
} from "./PostsSlice";

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    api: {
      get: vi.fn(),
      post: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
    },
  };
});

const getMock = vi.mocked(api.get);
const postMock = vi.mocked(api.post);
const putMock = vi.mocked(api.put);
const deleteMock = vi.mocked(api.delete);

function makeStore(withPosts = false) {
  return createTestStore({
    auth: {
      userData: null,
      userToken: "tok-1",
      isAuth: true,
      isError: false,
      isLoading: false,
    },
    ...(withPosts
      ? {
          posts: {
            allPosts: [mockPost],
            myPosts: [mockPost],
            isLoading: false,
            isError: false,
            postComments: null,
            singlePost: mockPost,
            myInfo: mockMyInfo,
            myId: mockMyInfo.user._id,
          },
        }
      : {}),
  });
}

describe("PostsSlice", () => {
  beforeEach(() => {
    getMock.mockReset();
    postMock.mockReset();
    putMock.mockReset();
    deleteMock.mockReset();
  });

  it("resets singlePost to null", () => {
    const store = makeStore(true);
    const state = postsReducer(store.getState().posts, resetSinglePost());
    expect(state.singlePost).toBeNull();
  });

  it("fetches posts, myPosts, singlePost, and myData and handles errors", async () => {
    const post2 = { ...mockPost, id: "post-2" };
    const store = makeStore();

    getMock.mockResolvedValueOnce({ data: { posts: [mockPost, post2] } });
    await store.dispatch(getPosts(10));
    expect(getMock).toHaveBeenCalledWith("/posts?limit=10", { headers: { token: "tok-1" } });
    expect(store.getState().posts.allPosts?.map((p) => p.id)).toEqual(["post-2", "post-1"]);

    getMock.mockRejectedValueOnce(new Error("boom"));
    await store.dispatch(getPosts(undefined));
    expect(store.getState().posts.isError).toBe(true);

    getMock.mockResolvedValueOnce({ data: { posts: [mockPost, post2] } });
    await store.dispatch(getMyPosts({ id: "user-1" }));
    expect(getMock).toHaveBeenCalledWith("/users/user-1/posts?limit=25", {
      headers: { token: "tok-1" },
    });
    expect(store.getState().posts.myPosts?.map((p) => p.id)).toEqual(["post-2", "post-1"]);

    getMock.mockRejectedValueOnce(new Error("boom"));
    await store.dispatch(getMyPosts({ id: "user-1", limit: 5 }));
    expect(store.getState().posts.isError).toBe(true);

    getMock.mockResolvedValueOnce({ data: { message: "success", post: mockPost } });
    await store.dispatch(getSinglePost("post-1"));
    expect(store.getState().posts.singlePost).toEqual(mockPost);

    getMock.mockRejectedValueOnce(new Error("not found"));
    await store.dispatch(getSinglePost("missing"));
    expect(store.getState().posts.isError).toBe(true);

    getMock.mockResolvedValueOnce({ data: mockMyInfo });
    await store.dispatch(getMyData());
    expect(store.getState().posts.myId).toBe("user-1");

    getMock.mockRejectedValueOnce(new Error("unauth"));
    await store.dispatch(getMyData());
    expect(store.getState().posts.isError).toBe(true);
  });

  it("creates, updates, and deletes posts in state", async () => {
    const store = makeStore(true);
    const file = new File(["img"], "photo.png", { type: "image/png" });

    postMock.mockResolvedValueOnce({ data: { message: "success" } });
    const created = await store.dispatch(createPost({ body: "New", image: file }));
    expect(createPost.fulfilled.match(created)).toBe(true);

    postMock.mockResolvedValueOnce({ data: { message: "failed" } });
    const badCreate = await store.dispatch(createPost({ body: "New" }));
    expect(createPost.rejected.match(badCreate)).toBe(true);

    putMock.mockResolvedValueOnce({
      data: { message: "success", post: { image: "https://example.com/updated.png" } },
    });
    await store.dispatch(updatePost({ postId: "post-1", body: "Edited", image: file }));
    expect(store.getState().posts.allPosts?.[0].body).toBe("Edited");
    expect(store.getState().posts.myPosts?.[0].image).toBe("https://example.com/updated.png");
    expect(store.getState().posts.singlePost?.body).toBe("Edited");

    putMock.mockRejectedValueOnce(new Error("update error"));
    const failedUpdate = await store.dispatch(updatePost({ postId: "post-1", body: "X" }));
    expect(updatePost.rejected.match(failedUpdate)).toBe(true);

    deleteMock.mockResolvedValueOnce({ data: { message: "success" } });
    await store.dispatch(deletePost("post-1"));
    expect(store.getState().posts.allPosts).toEqual([]);
    expect(store.getState().posts.myPosts).toEqual([]);
    expect(store.getState().posts.singlePost).toBeNull();

    deleteMock.mockRejectedValueOnce(new Error("delete error"));
    const failedDelete = await store.dispatch(deletePost("post-2"));
    expect(deletePost.rejected.match(failedDelete)).toBe(true);
  });

  it("adds, updates, and deletes comments across post lists and uploads profile photo", async () => {
    const store = makeStore(true);
    const added = { ...mockComment, _id: "comment-3", content: "Added" };

    postMock.mockResolvedValueOnce({
      data: { message: "success", comments: [...mockPost.comments, added] },
    });
    await store.dispatch(addComment({ content: "Added", post: "post-1" }));
    expect(store.getState().posts.allPosts?.[0].comments).toHaveLength(3);
    expect(store.getState().posts.singlePost?.comments).toHaveLength(3);

    postMock.mockRejectedValueOnce(new Error("comment fail"));
    const badAdd = await store.dispatch(addComment({ content: "X", post: "post-1" }));
    expect(addComment.rejected.match(badAdd)).toBe(true);

    putMock.mockResolvedValueOnce({ data: { message: "success" } });
    await store.dispatch(
      updateComment({ commentId: "comment-1", postId: "post-1", content: "Edited comment" })
    );
    expect(store.getState().posts.allPosts?.[0].comments[0].content).toBe("Edited comment");

    putMock.mockRejectedValueOnce(new Error("bad comment"));
    const badUpdate = await store.dispatch(
      updateComment({ commentId: "comment-1", postId: "post-1", content: "X" })
    );
    expect(updateComment.rejected.match(badUpdate)).toBe(true);

    deleteMock.mockResolvedValueOnce({ data: { message: "success" } });
    await store.dispatch(deleteComment({ commentId: "comment-1", postId: "post-1" }));
    expect(store.getState().posts.allPosts?.[0].comments.some((c) => c._id === "comment-1")).toBe(
      false
    );

    deleteMock.mockRejectedValueOnce(new Error("del comment fail"));
    const badDel = await store.dispatch(
      deleteComment({ commentId: "comment-2", postId: "post-1" })
    );
    expect(deleteComment.rejected.match(badDel)).toBe(true);

    const photo = new File(["avatar"], "a.png", { type: "image/png" });
    putMock.mockResolvedValueOnce({ data: { message: "success" } });
    const okPhoto = await store.dispatch(uploadProfilePhoto(photo));
    expect(uploadProfilePhoto.fulfilled.match(okPhoto)).toBe(true);

    putMock.mockRejectedValueOnce(new Error("upload fail"));
    const badPhoto = await store.dispatch(uploadProfilePhoto(photo));
    expect(uploadProfilePhoto.rejected.match(badPhoto)).toBe(true);
  });
});
