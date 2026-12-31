"use client";

import { ChangeEvent, useState } from "react";
import Image from "next/image";
import { PlusCircle, User } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { getMyData, uploadProfilePhoto } from "@/lib/Redux/PostsSlice";
import { useAppDispatch } from "@/lib/Redux/ReduxStore";

interface ProfileImageProps {
  src: string;
  alt: string;
}

export default function ProfileImage({ src, alt }: ProfileImageProps) {
  const [isHovered, setIsHovered] = useState(false);
  const dispatch = useAppDispatch();

  const changeProfilePhoto = async (img: File) => {
    const result = await dispatch(uploadProfilePhoto(img));
    if (uploadProfilePhoto.fulfilled.match(result)) {
      toast({
        title: "Success",
        variant: "success",
        description: "Profile photo updated successfully",
      });
      void dispatch(getMyData());
      return;
    }

    toast({
      title: "Error",
      variant: "destructive",
      description: result.payload || "Something went wrong! please try again",
    });
  };

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void changeProfilePhoto(file);
    }
  };

  return (
    <div
      className="relative w-64 h-64"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="relative w-full h-full rounded-full border-2 border-white overflow-hidden bg-muted flex items-center justify-center">
        {src ? (
          <Image src={src} alt={alt} fill className="object-cover" />
        ) : (
          <User className="w-20 h-20 text-muted-foreground" aria-hidden="true" />
        )}
      </div>
      <label
        htmlFor="profile-image-upload"
        className={`absolute bottom-4 right-4 w-12 h-12 bg-gray-700 rounded-full flex items-center justify-center cursor-pointer transition-opacity duration-200 ${
          isHovered ? "opacity-100" : "opacity-0"
        }`}
      >
        <PlusCircle className="w-6 h-6 text-white" />
        <input
          id="profile-image-upload"
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleImageChange}
        />
      </label>
    </div>
  );
}
