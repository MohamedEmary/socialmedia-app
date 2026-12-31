"use client";

import { use, useEffect } from "react";
import { Post as PostType } from "@/app/types/post.types";
import Post from "@/components/post/post";
import { PostSkeleton } from "@/components/post-skeleton";
import { useAuthGuard } from "@/hooks/use-auth-guard";
import { getSinglePost, resetSinglePost } from "@/lib/Redux/PostsSlice";
import { useAppDispatch, useAppSelector } from "@/lib/Redux/ReduxStore";

function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const dispatch = useAppDispatch();
  const isAuth = useAuthGuard("protected");
  const post: PostType | null = useAppSelector((state) => state.posts.singlePost);

  useEffect(() => {
    if (!isAuth) {
      return;
    }
    if (post?.id !== id) {
      dispatch(resetSinglePost());
    }
    void dispatch(getSinglePost(id));
  }, [dispatch, id, isAuth, post?.id]);

  return (
    <>{post ? <Post post={post} showAllComments={true} /> : <PostSkeleton commentCount={3} />}</>
  );
}

export default Page;
