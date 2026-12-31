"use client";

import { useEffect } from "react";
import { Post as PostType } from "./types/post.types";
import { PostSkeletonList } from "@/components/post-skeleton";
import { useAuthGuard } from "@/hooks/use-auth-guard";
import { getPosts } from "@/lib/Redux/PostsSlice";
import { useAppDispatch, useAppSelector } from "@/lib/Redux/ReduxStore";
import AddPost from "../components/add-post";
import Post from "../components/post/post";

export default function Page() {
  const dispatch = useAppDispatch();
  const isAuth = useAuthGuard("protected");
  const allPosts: PostType[] | null = useAppSelector((state) => state.posts.allPosts);
  const token = useAppSelector((state) => state.auth.userToken);

  useEffect(() => {
    if (isAuth && token) {
      void dispatch(getPosts(30));
    }
  }, [isAuth, token, dispatch]);

  const handleFeedRefresh = () => {
    void dispatch(getPosts(30));
  };

  return (
    <>
      <AddPost onNewPostAdded={handleFeedRefresh} />
      <div className="space-y-3">
        {allPosts ? (
          allPosts.map((post) => <Post key={post.id} post={post} />)
        ) : (
          <PostSkeletonList />
        )}
      </div>
    </>
  );
}
