import { MoreHorizontal } from "lucide-react";
import { User } from "@/app/types/post.types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { CardHeader } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/hooks/use-toast";
import { deletePost } from "@/lib/Redux/PostsSlice";
import { useAppDispatch, useAppSelector } from "@/lib/Redux/ReduxStore";
import { useHandleOpenPost } from "@/lib/utils";

interface PostHeaderProps {
  user: User;
  createdAt: string;
  postId: string;
  onEdit: () => void;
  onDelete: () => void;
}

export default function PostHeader({ user, createdAt, postId, onEdit, onDelete }: PostHeaderProps) {
  const handleOpenPost = useHandleOpenPost();
  const dispatch = useAppDispatch();
  const myId = useAppSelector((state) => state.posts.myId);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const handleRemovePost = async () => {
    const result = await dispatch(deletePost(postId));
    if (deletePost.fulfilled.match(result)) {
      toast({
        title: "Success",
        description: "Post deleted successfully",
        variant: "success",
      });
      onDelete();
      return;
    }

    toast({
      title: "Error",
      description: result.payload || "An error occurred while deleting the post",
      variant: "destructive",
    });
  };

  return (
    <CardHeader className="flex flex-row items-center gap-4">
      <Avatar>
        <AvatarImage src={user.photo || undefined} alt={user.name || ""} className="object-cover" />
        <AvatarFallback>{user.name?.[0] || ""}</AvatarFallback>
      </Avatar>
      <div className="flex-1">
        <h2 className="text-lg font-semibold">{user.name}</h2>
        <button
          type="button"
          className="text-sm text-gray-500 cursor-pointer inline-block hover:underline"
          onClick={() => handleOpenPost(postId)}
        >
          {formatDate(createdAt)}
        </button>
      </div>
      <div className="flex items-center gap-2">
        {user._id === myId && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <MoreHorizontal className="h-4 w-4" />
                <span className="sr-only">Post options</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onEdit}>Edit</DropdownMenuItem>
              <DropdownMenuItem onClick={() => void handleRemovePost()}>Delete</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </CardHeader>
  );
}
