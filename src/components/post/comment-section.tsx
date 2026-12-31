import { useState } from "react";
import { MessageCircle, MoreHorizontal, Send } from "lucide-react";
import { Comment as CommentType } from "@/app/types/post.types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { CardFooter } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { addComment, deleteComment, updateComment } from "@/lib/Redux/PostsSlice";
import { useAppDispatch, useAppSelector } from "@/lib/Redux/ReduxStore";
import { useHandleOpenPost } from "@/lib/utils";

interface CommentSectionProps {
  commentsArr: CommentType[];
  showAllComments: boolean;
  postId: string;
  postCreatorId: string;
}

const COMMENT_LENGTH_ERROR = `"content" length must be less than or equal to 30 characters long`;

export default function CommentSection({
  commentsArr,
  showAllComments,
  postId,
  postCreatorId,
}: CommentSectionProps) {
  const [newComment, setNewComment] = useState<string>("");
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [commentBeingEdited, setCommentBeingEdited] = useState<string>("");
  const dispatch = useAppDispatch();
  const handleOpenPost = useHandleOpenPost();
  const myId = useAppSelector((state) => state.posts.myId);

  const handleAddComment = async () => {
    const content = newComment.trim();
    if (!content) {
      return;
    }

    const result = await dispatch(addComment({ content, post: postId }));
    if (addComment.fulfilled.match(result)) {
      setNewComment("");
      return;
    }

    toast({
      title: "Error",
      description: result.payload || "An error occurred while adding the comment",
      variant: "destructive",
    });
  };

  const handleUpdateComment = async (commentId: string) => {
    const result = await dispatch(
      updateComment({
        commentId,
        postId,
        content: commentBeingEdited,
      })
    );

    if (updateComment.fulfilled.match(result)) {
      toast({
        title: "Success",
        description: "Comment updated successfully",
        variant: "success",
      });
      return;
    }

    const description =
      result.payload === COMMENT_LENGTH_ERROR
        ? "Comment must be less than 30 characters long"
        : "An error occurred while updating the comment";
    toast({
      title: "Error",
      description,
      variant: "destructive",
    });
  };

  const handleDeleteComment = async (commentId: string) => {
    const result = await dispatch(deleteComment({ commentId, postId }));
    if (deleteComment.fulfilled.match(result)) {
      toast({
        title: "Success",
        description: "Comment deleted successfully",
        variant: "success",
      });
      return;
    }

    toast({
      title: "Error",
      description: result.payload || "An error occurred while deleting the comment",
      variant: "destructive",
    });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <CardFooter className="flex flex-col gap-4">
      <div className="flex items-center gap-2 text-sm text-gray-500 w-full">
        <button
          type="button"
          className="flex items-center gap-2 cursor-pointer hover:underline"
          onClick={() => handleOpenPost(postId)}
        >
          <MessageCircle size={20} aria-hidden="true" />
          <span>{commentsArr.length} comments</span>
        </button>
      </div>
      <div className="flex w-full items-center gap-2">
        <Input
          placeholder="Add a comment..."
          value={newComment}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              void handleAddComment();
            }
          }}
          onChange={(e) => setNewComment(e.target.value)}
          className="flex-1"
        />
        <Button
          size="icon"
          onClick={() => void handleAddComment()}
          variant="outline"
          className="text-black dark:text-white bg-transparent"
        >
          <Send className="h-4 w-4" />
          <span className="sr-only">Send comment</span>
        </Button>
      </div>

      {commentsArr.length > 0 && (
        <div className="w-full space-y-4">
          {(showAllComments ? commentsArr : [commentsArr[0]]).map((comment) => (
            <div key={comment._id} className="flex items-start gap-2">
              <Avatar className="w-8 h-8">
                <AvatarImage
                  src={comment.commentCreator.photo || undefined}
                  alt={comment.commentCreator.name || ""}
                />
                <AvatarFallback>{comment.commentCreator.name?.[0]}</AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold">{comment.commentCreator.name}</p>
                  <p className="text-xs text-gray-500">{formatDate(comment.createdAt || "")}</p>
                </div>
                {editingCommentId === comment._id ? (
                  <div className="mt-1 space-y-2">
                    <Input
                      value={commentBeingEdited}
                      onChange={(e) => setCommentBeingEdited(e.target.value)}
                      className="w-full"
                    />
                    <div className="flex justify-end gap-2">
                      <Button onClick={() => setEditingCommentId(null)} variant="outline" size="sm">
                        Cancel
                      </Button>
                      <Button
                        onClick={() => {
                          void handleUpdateComment(comment._id || "");
                          setEditingCommentId(null);
                        }}
                        size="sm"
                      >
                        Save
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm">{comment.content}</p>
                )}
              </div>
              {comment.commentCreator._id === myId && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <MoreHorizontal className="h-4 w-4" />
                      <span className="sr-only">Comment options</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={() => {
                        setEditingCommentId(comment._id);
                        setCommentBeingEdited(comment.content || "");
                      }}
                    >
                      Edit
                    </DropdownMenuItem>
                    {postCreatorId === myId && (
                      <DropdownMenuItem onClick={() => void handleDeleteComment(comment._id || "")}>
                        Delete
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          ))}
          {!showAllComments && commentsArr.length > 1 && (
            <Button variant="link" onClick={() => handleOpenPost(postId)} className="mt-2 px-0">
              Show all comments
            </Button>
          )}
        </div>
      )}
    </CardFooter>
  );
}
