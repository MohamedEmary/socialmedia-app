import { describe, expect, it } from "vitest";
import reduxStore, { useAppDispatch, useAppSelector } from "./ReduxStore";

describe("ReduxStore", () => {
  it("configures auth and posts reducers and exports typed hooks", () => {
    const state = reduxStore.getState();
    expect(state.auth).toEqual({
      userData: null,
      userToken: null,
      isAuth: false,
      isError: false,
      isLoading: false,
    });
    expect(state.posts).toEqual({
      allPosts: null,
      myPosts: null,
      isLoading: false,
      isError: false,
      postComments: null,
      singlePost: null,
      myInfo: null,
      myId: null,
    });
    expect(typeof useAppDispatch).toBe("function");
    expect(typeof useAppSelector).toBe("function");
  });
});
