import React, { ReactNode } from 'react';
import Header from '@/components/Header';
import { Toaster } from 'sonner';

interface LayoutProps {
  children: ReactNode;
  onSearch?: (query: string) => void;
  onLocationSelect?: (location: { name: string; position: { lat: number; lng: number } }) => void;
}

const Layout = ({ children, onSearch = () => {}, onLocationSelect }: LayoutProps) => {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-900">
      <Header onSearch={onSearch} onLocationSelect={onLocationSelect} />
      
      <main className="flex-grow container mx-auto px-4 py-6">
        {children}
      </main>
      
      <footer className="py-6 bg-gray-100 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
        <div className="container mx-auto px-4 text-center text-sm text-gray-500 dark:text-gray-400">
          <p>Virtual Tour Builder &copy; {new Date().getFullYear()}</p>
        </div>
      </footer>
      
      <Toaster position="top-right" />
    </div>
  );
};

export default Layout;
