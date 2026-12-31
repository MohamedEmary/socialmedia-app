"use client";

import { useEffect, useState } from "react";
import AddPost from "@/components/add-post";
import Post from "@/components/post/post";
import { PostSkeletonList } from "@/components/post-skeleton";
import ProfileImage from "@/components/profile-image";
import { useAuthGuard } from "@/hooks/use-auth-guard";
import { getMyData, getMyPosts } from "@/lib/Redux/PostsSlice";
import { useAppDispatch, useAppSelector } from "@/lib/Redux/ReduxStore";
import { Post as PostType } from "../types/post.types";

export default function Page() {
  const dispatch = useAppDispatch();
  useAuthGuard("protected");

  const myPosts: PostType[] | null = useAppSelector((state) => state.posts.myPosts);
  const myInfo = useAppSelector((state) => state.posts.myInfo);
  const id = useAppSelector((state) => state.posts.myId);
  const token = useAppSelector((state) => state.auth.userToken);
  const [postsChanged, setPostsChanged] = useState(false);

  useEffect(() => {
    if (token) {
      void dispatch(getMyData());
    }
  }, [dispatch, token]);

  useEffect(() => {
    if (token && id) {
      void dispatch(getMyPosts({ id, limit: 30 }));
    }
  }, [dispatch, token, id, postsChanged]);

  const handlePostsChanged = () => {
    setPostsChanged((prev) => !prev);
  };

  return (
    <>
      <div className="flex flex-col justify-center items-center py-4">
        <ProfileImage src={myInfo?.user.photo || ""} alt={myInfo?.user.name || ""} />
        {myInfo?.user.name && <h1 className="mt-4 text-2xl font-bold">{myInfo.user.name}</h1>}
      </div>

      <AddPost onNewPostAdded={handlePostsChanged} />
      <div className="space-y-3">
        {myPosts ? (
          myPosts.map((post) => (
            <Post post={post} key={post.id} onPostDeleted={handlePostsChanged} />
          ))
        ) : (
          <PostSkeletonList />
        )}
      </div>
    </>
  );
}
