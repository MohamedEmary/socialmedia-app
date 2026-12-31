import React, { PropsWithChildren } from "react";
import { combineReducers, configureStore } from "@reduxjs/toolkit";
import { render, RenderOptions } from "@testing-library/react";
import { Provider } from "react-redux";
import AuthSlice from "@/lib/Redux/AuthSlice";
import PostsSlice from "@/lib/Redux/PostsSlice";
import { Comment, Post, User } from "@/app/types/post.types";
import { myInfo as MyInfo } from "@/app/types/other.type";

const rootReducer = combineReducers({
  auth: AuthSlice,
  posts: PostsSlice,
});

export type TestRootState = ReturnType<typeof rootReducer>;

export function createTestStore(preloadedState?: Partial<TestRootState>) {
  return configureStore({
    reducer: rootReducer,
    preloadedState,
  });
}

interface ExtendedRenderOptions extends Omit<RenderOptions, "wrapper"> {
  preloadedState?: Partial<TestRootState>;
  store?: ReturnType<typeof createTestStore>;
}

export function renderWithStore(
  ui: React.ReactElement,
  {
    preloadedState,
    store = createTestStore(preloadedState),
    ...renderOptions
  }: ExtendedRenderOptions = {}
) {
  function Wrapper({ children }: PropsWithChildren) {
    return <Provider store={store}>{children}</Provider>;
  }

  return {
    store,
    ...render(ui, { wrapper: Wrapper, ...renderOptions }),
  };
}

export const mockUser: User = {
  _id: "user-1",
  name: "Alice Example",
  photo: "https://linked-posts.routemisr.com/uploads/alice.png",
};

export const mockOtherUser: User = {
  _id: "user-2",
  name: "Bob Example",
  photo: "https://linked-posts.routemisr.com/uploads/bob.png",
};

export const mockComment: Comment = {
  _id: "comment-1",
  content: "First comment",
  commentCreator: mockUser,
  post: "post-1",
  createdAt: "2024-10-20T12:00:00.000Z",
};

export const mockComment2: Comment = {
  _id: "comment-2",
  content: "Second comment",
  commentCreator: mockOtherUser,
  post: "post-1",
  createdAt: "2024-10-21T12:00:00.000Z",
};

export const mockPost: Post = {
  id: "post-1",
  body: "Hello world\nSecond line",
  image: "https://linked-posts.routemisr.com/uploads/post1.png",
  user: mockUser,
  comments: [mockComment, mockComment2],
  createdAt: "2024-10-19T12:00:00.000Z",
};

export const mockMyInfo: MyInfo = {
  message: "success",
  user: {
    _id: "user-1",
    name: "Alice Example",
    email: "alice@example.com",
    dateOfBirth: "1995-05-15",
    gender: "female",
    photo: "https://linked-posts.routemisr.com/uploads/alice.png",
    createdAt: "2024-01-01T00:00:00.000Z",
  },
};
