"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useFormik } from "formik";
import { AtSign, Loader2, Lock, LogIn, User } from "lucide-react";
import * as yup from "yup";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuthGuard } from "@/hooks/use-auth-guard";
import { toast } from "@/hooks/use-toast";
import { demoLogin, login } from "@/lib/Redux/AuthSlice";
import { useAppDispatch } from "@/lib/Redux/ReduxStore";
import { loginData } from "../types/auth.types";

const loginSchema = yup.object().shape({
  email: yup.string().email("Invalid Email Address").required("Email is required"),
  password: yup.string().required("Password is required"),
});

export default function Page() {
  const [isLoading, setIsLoading] = useState(false);
  const dispatch = useAppDispatch();
  const router = useRouter();
  useAuthGuard("guest");

  const handleLogin = async (values: loginData) => {
    setIsLoading(true);
    const result = await dispatch(login(values));
    setIsLoading(false);

    if (login.fulfilled.match(result)) {
      router.push("/");
      return;
    }

    toast({
      variant: "destructive",
      title: "Error",
      description: result.payload || "incorrect email or password",
    });
  };

  const handleDemoLogin = async () => {
    setIsLoading(true);
    const result = await dispatch(demoLogin());
    setIsLoading(false);

    if (demoLogin.fulfilled.match(result)) {
      router.push("/");
      return;
    }

    toast({
      variant: "destructive",
      title: "Error",
      description: result.payload || "Demo login is unavailable",
    });
  };

  const formik = useFormik<loginData>({
    initialValues: { email: "", password: "" },
    validationSchema: loginSchema,
    onSubmit: (values) => {
      void handleLogin(values);
    },
  });

  return (
    <Card className="w-full sm:w-[400px] mx-auto md:mt-32">
      <CardHeader>
        <CardTitle className="text-2xl">Login Now:</CardTitle>
      </CardHeader>
      <form onSubmit={formik.handleSubmit}>
        <CardContent>
          <div className="grid w-full items-center gap-4">
            <div className="flex flex-col space-y-1.5">
              <Label className="font-bold" htmlFor="email">
                Email
              </Label>
              <div className="relative">
                <AtSign className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  name="email"
                  onBlur={formik.handleBlur}
                  onChange={formik.handleChange}
                  value={formik.values.email}
                  className="pl-8"
                />
              </div>
              {formik.errors.email && formik.touched.email && (
                <span className="text-red-600 p-2 border border-red-600 my-2 rounded-md text-sm dark:bg-transparent bg-red-100">
                  {formik.errors.email}
                </span>
              )}
              <Label className="font-bold" htmlFor="password">
                Password
              </Label>
              <div className="relative">
                <Lock className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  name="password"
                  className="pl-8"
                  onBlur={formik.handleBlur}
                  onChange={formik.handleChange}
                  value={formik.values.password}
                />
              </div>
              {formik.errors.password && formik.touched.password && (
                <span className="text-red-600 p-2 border border-red-600 my-2 rounded-md text-sm dark:bg-transparent bg-red-100">
                  {formik.errors.password}
                </span>
              )}
            </div>
          </div>
        </CardContent>
        <CardFooter className="space-x-2">
          <Button type="submit" className="w-full" variant="outline" disabled={isLoading}>
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <>
                <LogIn className="mr-2 h-4 w-4" /> Login
              </>
            )}
          </Button>
          <Button
            type="button"
            onClick={() => void handleDemoLogin()}
            className="w-full"
            variant="outline"
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <>
                <User className="mr-2 h-4 w-4" /> Demo Login
              </>
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
