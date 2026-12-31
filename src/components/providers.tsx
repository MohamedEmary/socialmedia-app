"use client";

import { Provider } from "react-redux";
import { Navbar } from "@/components/navbar";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/toaster";
import reduxStore from "@/lib/Redux/ReduxStore";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <Provider store={reduxStore}>
        <Navbar />
        <div className="container md:mt-16 mt-2">{children}</div>
        <Toaster />
      </Provider>
    </ThemeProvider>
  );
}
