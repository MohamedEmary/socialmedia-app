"use client";

import { useEffect, useState } from "react";
import { Post as PostType } from "@/app/types/post.types";
import { Card } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";
import { updatePost } from "@/lib/Redux/PostsSlice";
import { useAppDispatch } from "@/lib/Redux/ReduxStore";
import CommentSection from "./comment-section";
import PostContent from "./post-content";
import PostHeader from "./post-header";

interface PostProps {
  post: PostType;
  showAllComments?: boolean;
  onPostDeleted?: () => void;
}

export default function Post({ post, showAllComments = false, onPostDeleted }: PostProps) {
  const [editingPost, setEditingPost] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const dispatch = useAppDispatch();

  useEffect(() => {
    return () => {
      if (previewImage) {
        URL.revokeObjectURL(previewImage);
      }
    };
  }, [previewImage]);

  const handleUpdatePost = async (updatedBody: string, updatedImage: File | null) => {
    if (!post.id) {
      return;
    }

    const result = await dispatch(
      updatePost({ postId: post.id, body: updatedBody, image: updatedImage })
    );
    if (updatePost.fulfilled.match(result)) {
      toast({
        title: "Success",
        description: "Post updated successfully",
        variant: "success",
      });
      if (updatedImage && !result.payload.image) {
        setPreviewImage(URL.createObjectURL(updatedImage));
      } else {
        setPreviewImage(null);
      }
    } else {
      toast({
        title: "Error",
        description: result.payload || "An error occurred while updating the post.",
        variant: "destructive",
      });
    }

    setEditingPost(false);
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <PostHeader
        user={post.user}
        createdAt={post.createdAt || ""}
        postId={post.id || ""}
        onEdit={() => setEditingPost(true)}
        onDelete={onPostDeleted || (() => {})}
      />
      <PostContent
        body={post.body || ""}
        image={previewImage || post.image}
        editing={editingPost}
        onSave={(body, image) => void handleUpdatePost(body, image)}
        onCancel={() => setEditingPost(false)}
      />
      <CommentSection
        commentsArr={post.comments}
        showAllComments={showAllComments}
        postId={post.id || ""}
        postCreatorId={post.user._id || ""}
      />
    </Card>
  );
}
