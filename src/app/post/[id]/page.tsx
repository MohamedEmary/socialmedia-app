"use client";
import { Post as PostType } from "@/app/types/post.types";
import Post from "@/components/post/post";
import { PostSkeleton } from "@/components/post-skeleton";
import { getSinglePost, resetSinglePost } from "@/lib/Redux/PostsSlice";
import reduxStore, { RootState } from "@/lib/Redux/ReduxStore";
import { use, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/navigation";

function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const dispatch = useDispatch<typeof reduxStore.dispatch>();

  const post: PostType | null = useSelector(
    (state: RootState) => state.posts.singlePost
  );

  const isAuth = useSelector((state: RootState) => state.auth.isAuth);
  const router = useRouter();

  useEffect(() => {
    if (!isAuth) {
      router.replace("/login");
    } else {
      if (post?.id !== id) {
        dispatch(resetSinglePost());
      }
      dispatch(getSinglePost(id));
    }
  }, [dispatch, id, isAuth, router, post?.id]);

  return (
    <>
      {post ? (
        <Post post={post} showAllComments={true} />
      ) : (
        <PostSkeleton commentCount={3} />
      )}
    </>
  );
}

export default Page;
