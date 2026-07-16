import { ReactNode } from "react";
import Header from "@/components/Header";

interface LayoutProps {
  children: ReactNode;
  onSearch?: (query: string) => void;
}

const Layout = ({ children, onSearch = () => {} }: LayoutProps) => {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-950">
      <Header onSearch={onSearch} />
      <main className="container mx-auto px-4 py-6">{children}</main>
      <footer className="border-t bg-white py-5 text-center text-sm text-slate-500">
        Virtual Tour Builder keeps tours local, owned, and ready to publish.
      </footer>
    </div>
  );
};

export default Layout;
