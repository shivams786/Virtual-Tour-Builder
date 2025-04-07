import React, { useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { User, LogIn, LogOut, Map, ShieldCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

const UserMenu = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  
  // Debug authentication state
  useEffect(() => {
    console.log('UserMenu: Authentication state:', { isAuthenticated, user });
  }, [isAuthenticated, user]);
  
  // Get user initials for the avatar
  const getInitials = () => {
    if (!user) return '';
    
    if (user.name) {
      // Get initials from full name (first letter of first and last name)
      const nameParts = user.name.split(' ');
      if (nameParts.length > 1) {
        return `${nameParts[0][0]}${nameParts[nameParts.length - 1][0]}`.toUpperCase();
      }
      return user.name.charAt(0).toUpperCase();
    }
    
    return user.email.charAt(0).toUpperCase();
  };
  
  return (
    <div className="flex items-center gap-2">
      {isAuthenticated && user ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-9 w-9 rounded-full p-0">
              <Avatar className="h-full w-full">
                <AvatarFallback className="bg-indigo-600 text-white">
                  {getInitials()}
                </AvatarFallback>
              </Avatar>
              {user.role === "ADMIN" && (
                <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-green-500 border-2 border-white" />
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>My Account</DropdownMenuLabel>
            <DropdownMenuLabel className="text-xs font-normal text-muted-foreground flex items-center gap-2">
              {user.email}
              {user.role === "ADMIN" && <Badge className="bg-green-500 text-[10px]">Admin</Badge>}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            
            {user.role === "ADMIN" && (
              <>
                <DropdownMenuItem asChild>
                  <Link to="/admin" className="flex w-full cursor-pointer items-center">
                    <Map className="mr-2 h-4 w-4" />
                    <span>Create Tour</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
              </>
            )}
            
            <DropdownMenuItem onClick={() => logout()} className="text-destructive focus:text-destructive cursor-pointer">
              <LogOut className="mr-2 h-4 w-4" /> Sign Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <Button 
          variant="ghost" 
          size="sm" 
          className="gap-2 hover:bg-indigo-600 hover:text-white"
          onClick={() => navigate('/auth')}
        >
          <LogIn className="h-4 w-4" />
          <span>Sign In</span>
        </Button>
      )}
    </div>
  );
};

export default UserMenu;
