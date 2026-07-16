import React, { createContext, ReactNode, useContext, useMemo } from "react";

interface GoogleMapsKeyContextType {
  apiKey: string;
  isConfigured: boolean;
}

const GoogleMapsKeyContext = createContext<GoogleMapsKeyContextType | undefined>(undefined);

export const useGoogleMapsKey = () => {
  const context = useContext(GoogleMapsKeyContext);
  if (!context) {
    throw new Error("useGoogleMapsKey must be used within a GoogleMapsKeyProvider");
  }
  return context;
};

export const GoogleMapsKeyProvider = ({ children }: { children: ReactNode }) => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "";
  const value = useMemo(() => ({ apiKey, isConfigured: apiKey.trim().length > 0 }), [apiKey]);
  return <GoogleMapsKeyContext.Provider value={value}>{children}</GoogleMapsKeyContext.Provider>;
};

export const GoogleMapsKeyGate = ({ children }: { children: ReactNode }) => {
  const { isConfigured } = useGoogleMapsKey();
  if (!isConfigured) {
    return (
      <div className="flex h-full min-h-[240px] items-center justify-center rounded-md border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600">
        Add VITE_GOOGLE_MAPS_API_KEY to enable map search and draggable location markers. Tours, uploads, and panoramas still work without it.
      </div>
    );
  }
  return <>{children}</>;
};
