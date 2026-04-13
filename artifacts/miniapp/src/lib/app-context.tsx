import { createContext, useContext, useState, ReactNode } from "react";

interface AppContextType {
  activeToken: string | null;
  setActiveToken: (token: string | null) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [activeToken, setActiveToken] = useState<string | null>(null);

  return (
    <AppContext.Provider value={{ activeToken, setActiveToken }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error("useAppContext must be used within an AppProvider");
  }
  return context;
}
