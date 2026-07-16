import { FormEvent, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Compass, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import UserMenu from "@/components/UserMenu";

interface HeaderProps {
  onSearch: (query: string) => void;
}

const Header = ({ onSearch }: HeaderProps) => {
  const [query, setQuery] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSearch(query.trim());
  };

  return (
    <header className="sticky top-0 z-50 border-b bg-white/95 backdrop-blur">
      <div className="container mx-auto flex flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 font-semibold text-slate-950">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-tour-primary text-white">
              <Compass className="h-5 w-5" />
            </span>
            <span className="text-lg">Virtual Tour Builder</span>
          </Link>
          <div className="md:hidden">
            <UserMenu />
          </div>
        </div>

        <nav className="flex items-center gap-1 text-sm">
          <NavLink to="/explore" className={({ isActive }) => `rounded px-3 py-2 ${isActive ? "bg-slate-100 text-slate-950" : "text-slate-600 hover:text-slate-950"}`}>
            Explore
          </NavLink>
          <NavLink to="/dashboard" className={({ isActive }) => `rounded px-3 py-2 ${isActive ? "bg-slate-100 text-slate-950" : "text-slate-600 hover:text-slate-950"}`}>
            Create
          </NavLink>
        </nav>

        <div className="flex items-center gap-3">
          <form onSubmit={submit} className="relative w-full md:w-80">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search tours or places"
              className="pl-9"
            />
            <Button type="submit" size="sm" className="absolute right-1 top-1/2 h-7 -translate-y-1/2">
              Search
            </Button>
          </form>
          <div className="hidden md:block">
            <UserMenu />
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
