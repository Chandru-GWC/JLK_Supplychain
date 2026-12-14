import { createContext, useContext, useState, type ReactNode } from 'react';

interface RefreshContextValue {
  refreshToken: number;
  isRefreshing: boolean;
  triggerRefresh: () => void;
  setIsRefreshing: (val: boolean) => void;
}

const RefreshContext = createContext<RefreshContextValue>({
  refreshToken: 0,
  isRefreshing: false,
  triggerRefresh: () => {},
  setIsRefreshing: () => {},
});

export function RefreshProvider({ children }: { children: ReactNode }) {
  const [refreshToken, setRefreshToken] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const triggerRefresh = () => {
    setRefreshToken((prev) => prev + 1);
  };

  return (
    <RefreshContext.Provider
      value={{ refreshToken, isRefreshing, triggerRefresh, setIsRefreshing }}
    >
      {children}
    </RefreshContext.Provider>
  );
}

export function useRefreshContext() {
  return useContext(RefreshContext);
}
