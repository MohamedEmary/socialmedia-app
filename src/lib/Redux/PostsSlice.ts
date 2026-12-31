import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  Comment,
  CommentRequest,
  CommentResponse,
  PostResponse,
  Post as PostType,
} from "@/app/types/post.types";
import { myInfo } from "@/app/types/other.type";
import { api, getApiErrorMessage } from "@/lib/api";
import type { RootState } from "./ReduxStore";

interface InitialState {
  allPosts: null | PostType[];
  myPosts: null | PostType[];
  isLoading: boolean;
  isError: boolean;
  postComments: null | Comment[];
  singlePost: null | PostType;
  myInfo: null | myInfo;
  myId: null | string;
}

interface GetMyPostsArgs {
  id: string;
  limit?: number;
}

interface CreatePostArgs {
  body: string;
  image?: File | null;
}

interface UpdatePostArgs {
  postId: string;
  body: string;
  image?: File | null;
}

interface UpdatePostResult {
  postId: string;
  body: string;
  image?: string | null;
}

interface UpdateCommentArgs {
  commentId: string;
  postId: string;
  content: string;
}

interface DeleteCommentArgs {
  commentId: string;
  postId: string;
}

const initialState: InitialState = {
  allPosts: null,
  myPosts: null,
  isLoading: false,
  isError: false,
  postComments: null,
  singlePost: null,
  myInfo: null,
  myId: null,
};

function authHeaders(getState: () => unknown): Record<string, string> {
  const token = (getState() as RootState).auth.userToken;
  return token ? { token } : {};
}

function updatePostInState(
  state: InitialState,
  postId: string,
  updater: (post: PostType) => PostType
) {
  if (state.allPosts) {
    state.allPosts = state.allPosts.map((post) => (post.id === postId ? updater(post) : post));
  }
  if (state.myPosts) {
    state.myPosts = state.myPosts.map((post) => (post.id === postId ? updater(post) : post));
  }
  if (state.singlePost?.id === postId) {
    state.singlePost = updater(state.singlePost);
  }
}

export const getSinglePost = createAsyncThunk<PostResponse, string, { rejectValue: string }>(
  "posts/getSinglePost",
  async (id, { getState, rejectWithValue }) => {
    try {
      const response = await api.get<PostResponse>(`/posts/${id}`, {
        headers: authHeaders(getState),
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error, "Failed to load post"));
    }
  }
);

export const getMyData = createAsyncThunk<myInfo, void, { rejectValue: string }>(
  "posts/getMyData",
  async (_, { getState, rejectWithValue }) => {
    try {
      const response = await api.get<myInfo>("/users/profile-data", {
        headers: authHeaders(getState),
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error, "Failed to load profile data"));
    }
  }
);

export const getMyPosts = createAsyncThunk<PostType[], GetMyPostsArgs, { rejectValue: string }>(
  "posts/getMyPosts",
  async ({ id, limit = 25 }, { getState, rejectWithValue }) => {
    try {
      const response = await api.get<{ posts: PostType[] }>(`/users/${id}/posts?limit=${limit}`, {
        headers: authHeaders(getState),
      });
      return [...response.data.posts].reverse();
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error, "Failed to load user posts"));
    }
  }
);

export const getPosts = createAsyncThunk<PostType[], number | undefined, { rejectValue: string }>(
  "posts/getPosts",
  async (limit = 25, { getState, rejectWithValue }) => {
    try {
      const response = await api.get<{ posts: PostType[] }>(`/posts?limit=${limit}`, {
        headers: authHeaders(getState),
      });
      return [...response.data.posts].reverse();
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error, "Failed to load posts"));
    }
  }
);

export const createPost = createAsyncThunk<
  { message: string },
  CreatePostArgs,
  { rejectValue: string }
>("posts/createPost", async ({ body, image }, { getState, rejectWithValue }) => {
  try {
    const data = new FormData();
    data.append("body", body);
    if (image) {
      data.append("image", image);
    }

    const response = await api.post<{ message: string }>("/posts", data, {
      headers: authHeaders(getState),
    });
    if (response.data.message !== "success") {
      return rejectWithValue("An error occurred while creating your post.");
    }
    return response.data;
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "An error occurred while creating your post.")
    );
  }
});

export const updatePost = createAsyncThunk<
  UpdatePostResult,
  UpdatePostArgs,
  { rejectValue: string }
>("posts/updatePost", async ({ postId, body, image }, { getState, rejectWithValue }) => {
  try {
    const data = new FormData();
    data.append("body", body);
    if (image) {
      data.append("image", image);
    }

    const response = await api.put<{ message: string; post?: { image?: string | null } }>(
      `/posts/${postId}`,
      data,
      { headers: authHeaders(getState) }
    );
    if (response.data.message !== "success") {
      return rejectWithValue("An error occurred while updating the post.");
    }
    return {
      postId,
      body,
      image: response.data.post?.image,
    };
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error, "An error occurred while updating the post."));
  }
});

export const deletePost = createAsyncThunk<string, string, { rejectValue: string }>(
  "posts/deletePost",
  async (postId, { getState, rejectWithValue }) => {
    try {
      const response = await api.delete<{ message: string }>(`/posts/${postId}`, {
        headers: authHeaders(getState),
      });
      if (response.data.message !== "success") {
        return rejectWithValue("An error occurred while deleting the post");
      }
      return postId;
    } catch (error) {
      return rejectWithValue(
        getApiErrorMessage(error, "An error occurred while deleting the post")
      );
    }
  }
);

export const addComment = createAsyncThunk<
  CommentResponse & { postId: string },
  CommentRequest,
  { rejectValue: string }
>("posts/addComment", async (data, { getState, rejectWithValue }) => {
  try {
    const response = await api.post<CommentResponse>("/comments", data, {
      headers: authHeaders(getState),
    });
    if (response.data.message !== "success") {
      return rejectWithValue("An error occurred while adding the comment");
    }
    return {
      ...response.data,
      postId: data.post || "",
    };
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error, "An error occurred while adding the comment"));
  }
});

export const updateComment = createAsyncThunk<
  UpdateCommentArgs,
  UpdateCommentArgs,
  { rejectValue: string }
>("posts/updateComment", async ({ commentId, postId, content }, { getState, rejectWithValue }) => {
  try {
    const response = await api.put<{ message: string }>(
      `/comments/${commentId}`,
      { content },
      { headers: authHeaders(getState) }
    );
    if (response.data.message !== "success") {
      return rejectWithValue("An error occurred while updating the comment");
    }
    return { commentId, postId, content };
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "An error occurred while updating the comment")
    );
  }
});

export const deleteComment = createAsyncThunk<
  DeleteCommentArgs,
  DeleteCommentArgs,
  { rejectValue: string }
>("posts/deleteComment", async ({ commentId, postId }, { getState, rejectWithValue }) => {
  try {
    const response = await api.delete<{ message: string }>(`/comments/${commentId}`, {
      headers: authHeaders(getState),
    });
    if (response.data.message !== "success") {
      return rejectWithValue("An error occurred while deleting the comment");
    }
    return { commentId, postId };
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "An error occurred while deleting the comment")
    );
  }
});

export const uploadProfilePhoto = createAsyncThunk<
  { message: string },
  File,
  { rejectValue: string }
>("posts/uploadProfilePhoto", async (photo, { getState, rejectWithValue }) => {
  try {
    const data = new FormData();
    data.append("photo", photo);

    const response = await api.put<{ message: string }>("/users/upload-photo", data, {
      headers: authHeaders(getState),
    });
    if (response.data.message !== "success") {
      return rejectWithValue("Something went wrong! please try again");
    }
    return response.data;
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error, "Something went wrong! please try again"));
  }
});

const postsSlice = createSlice({
  name: "posts",
  initialState,
  reducers: {
    resetSinglePost: (state) => {
      state.singlePost = null;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(getPosts.pending, (state) => {
      state.isError = false;
      state.isLoading = true;
    });
    builder.addCase(getPosts.fulfilled, (state, action) => {
      state.allPosts = action.payload;
      state.isError = false;
      state.isLoading = false;
    });
    builder.addCase(getPosts.rejected, (state) => {
      state.isError = true;
      state.isLoading = false;
    });

    builder.addCase(getSinglePost.pending, (state) => {
      state.isError = false;
      state.isLoading = true;
    });
    builder.addCase(getSinglePost.fulfilled, (state, action) => {
      state.isError = false;
      state.isLoading = false;
      state.singlePost = action.payload.post;
    });
    builder.addCase(getSinglePost.rejected, (state) => {
      state.isError = true;
      state.isLoading = false;
    });

    builder.addCase(getMyPosts.pending, (state) => {
      state.isError = false;
      state.isLoading = true;
    });
    builder.addCase(getMyPosts.fulfilled, (state, action) => {
      state.myPosts = action.payload;
      state.isError = false;
      state.isLoading = false;
    });
    builder.addCase(getMyPosts.rejected, (state) => {
      state.isError = true;
      state.isLoading = false;
    });

    builder.addCase(getMyData.pending, (state) => {
      state.isError = false;
      state.isLoading = true;
    });
    builder.addCase(getMyData.fulfilled, (state, action) => {
      state.myInfo = action.payload;
      state.myId = action.payload.user._id;
      state.isError = false;
      state.isLoading = false;
    });
    builder.addCase(getMyData.rejected, (state) => {
      state.isError = true;
      state.isLoading = false;
    });

    builder.addCase(createPost.pending, (state) => {
      state.isError = false;
      state.isLoading = true;
    });
    builder.addCase(createPost.fulfilled, (state) => {
      state.isError = false;
      state.isLoading = false;
    });
    builder.addCase(createPost.rejected, (state) => {
      state.isError = true;
      state.isLoading = false;
    });

    builder.addCase(updatePost.pending, (state) => {
      state.isError = false;
      state.isLoading = true;
    });
    builder.addCase(updatePost.fulfilled, (state, action) => {
      state.isError = false;
      state.isLoading = false;
      updatePostInState(state, action.payload.postId, (post) => ({
        ...post,
        body: action.payload.body,
        image: action.payload.image !== undefined ? action.payload.image : post.image,
      }));
    });
    builder.addCase(updatePost.rejected, (state) => {
      state.isError = true;
      state.isLoading = false;
    });

    builder.addCase(deletePost.pending, (state) => {
      state.isError = false;
      state.isLoading = true;
    });
    builder.addCase(deletePost.fulfilled, (state, action) => {
      const postId = action.payload;
      state.isError = false;
      state.isLoading = false;
      if (state.allPosts) {
        state.allPosts = state.allPosts.filter((post) => post.id !== postId);
      }
      if (state.myPosts) {
        state.myPosts = state.myPosts.filter((post) => post.id !== postId);
      }
      if (state.singlePost?.id === postId) {
        state.singlePost = null;
      }
    });
    builder.addCase(deletePost.rejected, (state) => {
      state.isError = true;
      state.isLoading = false;
    });

    builder.addCase(addComment.pending, (state) => {
      state.isError = false;
      state.isLoading = true;
    });
    builder.addCase(addComment.fulfilled, (state, action) => {
      state.isError = false;
      state.isLoading = false;
      updatePostInState(state, action.payload.postId, (post) => ({
        ...post,
        comments: action.payload.comments,
      }));
    });
    builder.addCase(addComment.rejected, (state) => {
      state.isError = true;
      state.isLoading = false;
    });

    builder.addCase(updateComment.pending, (state) => {
      state.isError = false;
      state.isLoading = true;
    });
    builder.addCase(updateComment.fulfilled, (state, action) => {
      state.isError = false;
      state.isLoading = false;
      updatePostInState(state, action.payload.postId, (post) => ({
        ...post,
        comments: post.comments.map((comment) =>
          comment._id === action.payload.commentId
            ? { ...comment, content: action.payload.content }
            : comment
        ),
      }));
    });
    builder.addCase(updateComment.rejected, (state) => {
      state.isError = true;
      state.isLoading = false;
    });

    builder.addCase(deleteComment.pending, (state) => {
      state.isError = false;
      state.isLoading = true;
    });
    builder.addCase(deleteComment.fulfilled, (state, action) => {
      state.isError = false;
      state.isLoading = false;
      updatePostInState(state, action.payload.postId, (post) => ({
        ...post,
        comments: post.comments.filter((comment) => comment._id !== action.payload.commentId),
      }));
    });
    builder.addCase(deleteComment.rejected, (state) => {
      state.isError = true;
      state.isLoading = false;
    });

    builder.addCase(uploadProfilePhoto.pending, (state) => {
      state.isError = false;
      state.isLoading = true;
    });
    builder.addCase(uploadProfilePhoto.fulfilled, (state) => {
      state.isError = false;
      state.isLoading = false;
    });
    builder.addCase(uploadProfilePhoto.rejected, (state) => {
      state.isError = true;
      state.isLoading = false;
    });
  },
});

export const { resetSinglePost } = postsSlice.actions;
export default postsSlice.reducer;
