import { Link, useLocation } from "wouter";
import { useWallet } from "@solana/wallet-adapter-react";
import { useAppContext } from "@/lib/app-context";
import { Wallet, Plus, LayoutDashboard, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

export function BottomNav() {
  const [location] = useLocation();
  const { connected } = useWallet();
  const { activeToken } = useAppContext();

  const tabs = [
    {
      id: "/",
      label: "Connect",
      icon: Wallet,
      disabled: false,
    },
    {
      id: "/create",
      label: "Create",
      icon: Plus,
      disabled: !connected,
    },
    {
      id: "/dashboard",
      label: "Dashboard",
      icon: LayoutDashboard,
      disabled: !connected || !activeToken,
    },
    {
      id: "/manage",
      label: "Manage",
      icon: Settings,
      disabled: !connected || !activeToken,
    },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border px-2 py-2 pb-safe">
      <div className="flex justify-around items-center h-14 max-w-md mx-auto">
        {tabs.map((tab) => {
          const isActive = location === tab.id;
          const isDisabled = tab.disabled;

          if (isDisabled) {
            return (
              <div
                key={tab.id}
                className="flex flex-col items-center justify-center w-full h-full opacity-40 cursor-not-allowed"
              >
                <tab.icon className="w-5 h-5 mb-1" />
                <span className="text-[10px] font-medium">{tab.label}</span>
              </div>
            );
          }

          return (
            <Link
              key={tab.id}
              href={tab.id}
              className={cn(
                "flex flex-col items-center justify-center w-full h-full transition-colors",
                isActive
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <tab.icon className="w-5 h-5 mb-1" />
              <span className="text-[10px] font-medium">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
