import { ReactNode, useEffect } from "react";
import { BottomNav } from "./BottomNav";

export function Layout({ children }: { children: ReactNode }) {
  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);

  return (
    <div className="min-h-[100dvh] w-full bg-background text-foreground pb-20">
      <main className="w-full max-w-md mx-auto px-4 py-6">{children}</main>
      <BottomNav />
    </div>
  );
}
