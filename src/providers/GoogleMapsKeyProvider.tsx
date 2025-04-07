
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import GoogleMapsApiKeyInput from '@/components/GoogleMapsApiKeyInput';

interface GoogleMapsKeyContextType {
  apiKey: string | null;
  setApiKey: (key: string) => void;
}

const GoogleMapsKeyContext = createContext<GoogleMapsKeyContextType | undefined>(undefined);

export const useGoogleMapsKey = () => {
  const context = useContext(GoogleMapsKeyContext);
  if (!context) {
    throw new Error('useGoogleMapsKey must be used within a GoogleMapsKeyProvider');
  }
  return context;
};

interface GoogleMapsKeyProviderProps {
  children: ReactNode;
}

export const GoogleMapsKeyProvider = ({ children }: GoogleMapsKeyProviderProps) => {
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for saved API key in local storage
    const savedKey = localStorage.getItem('google_maps_api_key');
    if (savedKey) {
      setApiKey(savedKey);
    }
    setLoading(false);
  }, []);

  const handleApiKeySubmit = (key: string) => {
    setApiKey(key);
    localStorage.setItem('google_maps_api_key', key);
  };

  if (loading) {
    return <div className="flex justify-center items-center h-64">Loading...</div>;
  }

  return (
    <GoogleMapsKeyContext.Provider value={{ apiKey, setApiKey: handleApiKeySubmit }}>
      {children}
    </GoogleMapsKeyContext.Provider>
  );
};

export const GoogleMapsKeyGate = ({ children }: { children: ReactNode }) => {
  const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY; // You'll need to add your Google Maps API key here
  const { setApiKey } = useGoogleMapsKey();
  setApiKey(GOOGLE_MAPS_API_KEY);
  
  return <>{children}</>;
};
