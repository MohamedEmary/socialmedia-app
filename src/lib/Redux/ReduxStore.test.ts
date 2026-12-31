import { describe, expect, it } from "vitest";
import reduxStore from "./ReduxStore";

describe("ReduxStore", () => {
  it("configures auth and posts reducers with default state", () => {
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
  });
});
