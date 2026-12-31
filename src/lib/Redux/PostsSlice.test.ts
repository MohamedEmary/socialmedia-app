import { describe, expect, it, vi, beforeEach } from "vitest";
import axios from "axios";
import { createTestStore, mockMyInfo, mockPost } from "@/test/test-utils";
import postsReducer, {
  addComment,
  getMyData,
  getMyPosts,
  getPosts,
  getSinglePost,
  resetSinglePost,
} from "./PostsSlice";

vi.mock("axios", () => ({
  default: {
    request: vi.fn(),
  },
}));

const requestMock = vi.mocked(axios.request);

function makeStore() {
  return createTestStore({
    auth: {
      userData: null,
      userToken: "tok-1",
      isAuth: true,
      isError: false,
      isLoading: false,
    },
  });
}

describe("PostsSlice", () => {
  beforeEach(() => {
    requestMock.mockReset();
  });

  it("resets singlePost to null", () => {
    const store = makeStore();
    const state = postsReducer(
      { ...store.getState().posts, singlePost: mockPost },
      resetSinglePost()
    );
    expect(state.singlePost).toBeNull();
  });

  it("fetches posts with default and custom limit and reverses order", async () => {
    const post2 = { ...mockPost, id: "post-2" };
    requestMock.mockResolvedValueOnce({
      data: { posts: [mockPost, post2] },
    });
    const store = makeStore();
    await store.dispatch(getPosts(10));

    expect(requestMock).toHaveBeenCalledWith({
      url: "https://linked-posts.routemisr.com/posts?limit=10",
      headers: { token: "tok-1" },
    });
    expect(store.getState().posts.allPosts?.map((p) => p.id)).toEqual([
      "post-2",
      "post-1",
    ]);

    requestMock.mockRejectedValueOnce(new Error("boom"));
    await store.dispatch(getPosts(25));
    expect(store.getState().posts.isError).toBe(true);
    expect(store.getState().posts.isLoading).toBe(false);
  });

  it("fetches my posts and handles errors", async () => {
    const post2 = { ...mockPost, id: "post-2" };
    requestMock.mockResolvedValueOnce({
      data: { posts: [mockPost, post2] },
    });
    const store = makeStore();
    await store.dispatch(getMyPosts({ id: "user-1" }));

    expect(requestMock).toHaveBeenCalledWith({
      url: "https://linked-posts.routemisr.com/users/user-1/posts?limit=25",
      headers: { token: "tok-1" },
    });
    expect(store.getState().posts.myPosts?.map((p) => p.id)).toEqual([
      "post-2",
      "post-1",
    ]);

    requestMock.mockRejectedValueOnce(new Error("boom"));
    await store.dispatch(getMyPosts({ id: "user-1", limit: 5 }));
    expect(store.getState().posts.isError).toBe(true);
  });

  it("fetches a single post and handles errors", async () => {
    requestMock.mockResolvedValueOnce({
      data: { message: "success", post: mockPost },
    });
    const store = makeStore();
    await store.dispatch(getSinglePost("post-1"));

    expect(requestMock).toHaveBeenCalledWith({
      url: "https://linked-posts.routemisr.com/posts/post-1",
      headers: { token: "tok-1" },
    });
    expect(store.getState().posts.singlePost).toEqual(mockPost);

    requestMock.mockRejectedValueOnce(new Error("not found"));
    await store.dispatch(getSinglePost("missing"));
    expect(store.getState().posts.isError).toBe(true);
  });

  it("fetches my profile data and handles errors", async () => {
    requestMock.mockResolvedValueOnce({ data: mockMyInfo });
    const store = makeStore();
    await store.dispatch(getMyData());

    expect(requestMock).toHaveBeenCalledWith({
      url: "https://linked-posts.routemisr.com/users/profile-data",
      headers: { token: "tok-1" },
    });
    expect(store.getState().posts.myInfo).toEqual(mockMyInfo);
    expect(store.getState().posts.myId).toBe("user-1");

    requestMock.mockRejectedValueOnce(new Error("unauth"));
    await store.dispatch(getMyData());
    expect(store.getState().posts.isError).toBe(true);
  });

  it("adds a comment and handles axios error and rejected reducer state", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    requestMock.mockResolvedValueOnce({
      data: { message: "success", comments: mockPost.comments },
    });
    const store = makeStore();
    const res = await store.dispatch(
      addComment({ content: "Nice post", post: "post-1" })
    );
    expect(requestMock).toHaveBeenCalledWith({
      method: "post",
      url: "https://linked-posts.routemisr.com/comments",
      headers: { token: "tok-1" },
      data: { content: "Nice post", post: "post-1" },
    });
    expect(res.payload).toEqual({
      message: "success",
      comments: mockPost.comments,
    });
    expect(store.getState().posts.isLoading).toBe(false);

    const err = new Error("comment error");
    requestMock.mockRejectedValueOnce(err);
    await store.dispatch(addComment({ content: "Fail", post: "post-1" }));
    expect(logSpy).toHaveBeenCalledWith(err);
    logSpy.mockRestore();

    const pending = postsReducer(store.getState().posts, {
      type: addComment.pending.type,
    });
    expect(pending.isLoading).toBe(true);

    const rejected = postsReducer(pending, { type: addComment.rejected.type });
    expect(rejected.isError).toBe(true);
    expect(rejected.isLoading).toBe(false);
  });
});
