"use client";

import { ChangeEvent, useEffect, useState } from "react";
import Image from "next/image";
import { ImagePlus, SquarePen, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { createPost } from "@/lib/Redux/PostsSlice";
import { useAppDispatch } from "@/lib/Redux/ReduxStore";

interface AddPostProps {
  onNewPostAdded?: () => void;
}

export default function AddPost({ onNewPostAdded }: AddPostProps) {
  const [postText, setBody] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const dispatch = useAppDispatch();

  useEffect(() => {
    return () => {
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const handleBodyChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setBody(e.target.value);
  };

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      return;
    }
    setImage(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleRemoveImage = () => {
    setImage(null);
    setImagePreview(null);
  };

  const handleSubmit = async () => {
    const trimmed = postText.trim();
    if (!trimmed) {
      return;
    }

    const result = await dispatch(createPost({ body: trimmed, image }));
    if (createPost.fulfilled.match(result)) {
      toast({
        title: "Success",
        variant: "success",
        description: "Your post has been created successfully.",
      });
      onNewPostAdded?.();
    } else {
      toast({
        title: "Error",
        variant: "destructive",
        description: result.payload || "An error occurred while creating your post.",
      });
    }

    setBody("");
    setImage(null);
    setImagePreview(null);
  };

  return (
    <Card className="w-full max-w-2xl mx-auto mb-3">
      <CardHeader>
        <CardTitle className="text-xl flex items-center">
          <SquarePen className="inline-block pr-2" size={30} /> Create a New Post
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Textarea
            id="post-body"
            placeholder="What's on your mind?"
            value={postText}
            onChange={handleBodyChange}
            rows={4}
            className="resize-none"
          />
        </div>
        <div className="flex items-center space-x-2">
          {imagePreview && (
            <div className="relative w-20 h-20">
              <Image src={imagePreview} alt="Preview" fill className="rounded-md object-cover" />
              <Button
                variant="destructive"
                size="icon"
                aria-label="Remove image"
                className="absolute -top-2 -right-2 h-6 w-6 rounded-full"
                onClick={handleRemoveImage}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          )}
        </div>
        <div className="flex justify-between items-center">
          <Button onClick={() => void handleSubmit()} disabled={!postText.trim()}>
            Post
          </Button>
          <div className="flex items-center space-x-2">
            <Input
              id="post-image"
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="hidden"
            />
            <Label
              htmlFor="post-image"
              className="cursor-pointer flex items-center justify-center w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors"
            >
              <ImagePlus className="h-5 w-5 text-gray-600" />
            </Label>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
