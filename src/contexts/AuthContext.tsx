import React, { createContext, useState, useContext, ReactNode, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import axios from 'axios';

// Define user types and interfaces
export interface User {
  id: string;
  email: string;
  name?: string;
  role: string;
}

interface AuthResponse {
  user?: User;
  accessToken: string;
  refreshToken: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  register: (email: string, password: string, name?: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

// API URLs - replace these with your actual API endpoints
const API_URL = "http://localhost:8000/api"; // Replace with your actual API URL

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const { toast } = useToast();

  // Function to set tokens in localStorage
  const setTokens = (accessToken: string, refreshToken: string) => {
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
  };

  // Function to get access token
  const getAccessToken = () => {
    return localStorage.getItem('accessToken');
  };

  // Function to get refresh token
  const getRefreshToken = () => {
    return localStorage.getItem('refreshToken');
  };

  // Function to clear tokens
  const clearTokens = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('tourUser');
  };

  // Check for existing session on component mount
  useEffect(() => {
    const checkAuth = async () => {
      const accessToken = getAccessToken();
      const storedUser = localStorage.getItem('tourUser');
      
      if (accessToken) {
        try {
          if (storedUser) {
            const parsedUser = JSON.parse(storedUser);
            setUser(parsedUser);
            console.log('Restored authenticated user from localStorage:', parsedUser);
          } else {
            console.log("No Stored User Found");
          }
        } catch (error) {
          console.error('Failed to parse stored user data:', error);
          clearTokens();
        }
      }
      
      setIsLoading(false);
    };
    
    checkAuth();
  }, []);

  

  // Function to refresh the access token using refresh token
  const refreshUserToken = async (): Promise<boolean> => {
    const refreshToken = getRefreshToken();
    
    if (!refreshToken) {
      return false;
    }
    
    try {
      const response = await fetch(`${API_URL}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken }),
      });
      
      if (response.ok) {
        const data = await response.json();
        setTokens(data.accessToken, data.refreshToken);
        
        if (data.user) {
          setUser(data.user);
          localStorage.setItem('tourUser', JSON.stringify(data.user));
        } else {
          // If API doesn't return user data, create a user from the token
          console.log("Refresh User Token");
        }
        
        return true;
      }
    } catch (error) {
      console.error('Failed to refresh token:', error);
    }
    
    // If refresh failed, clear everything
    clearTokens();
    setUser(null);
    return false;
  };

  // Login function that calls your API
  const login = async (email: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    console.log('Login attempt with email:', email);

    try {
      const response: AuthResponse = await axios.post(
        "http://127.0.0.1:8000/api/token/",
        {
          email: email,
          password: password,
        }
      );

      setTokens(response.accessToken, response.refreshToken);

      toast({
        title: "Logged in successfully!",
        description: "You can create tours now",
      });

      console.log("User Logged in success");
      return true;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        toast({
          title: "Login failed",
          description: error.response?.data?.message || "An error occurred",
          variant: "destructive",
        });
        console.error("Login error:", error.response?.data);
        return false;
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Register function that calls your API
  const register = async (email: string, password: string, name?: string, last_name?: string): Promise<boolean> => {
    setIsLoading(true);
    console.log('Registration attempt with email:', email);

    try {
      const response: AuthResponse = await axios.post(
        "http://127.0.0.1:8000/api/users/",
        {
          email: email,
          first_name: name, // Assuming "name" is actually "first_name"
          last_name: last_name, // Add a last name if needed
          role: "VIEWER", // Default role, modify as needed
          password: password,
          password_confirm: password,
        }
      );

      // Set user state and store in localStorage
      let userData = response.user;
      setUser(userData);
      localStorage.setItem('tourUser', JSON.stringify(userData));

      toast({
        title: "Account created successfully!",
        description: "You can now sign in.",
      });

      console.log("User registered");
      return true;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        toast({
          title: "Registration failed",
          description: error.response?.data?.message || "An error occurred",
          variant: "destructive",
        });
        console.error("Registration error:", error.response?.data);
      }
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    // Log the current state before logout
    console.log('Logging out, current user:', user);
    
    // Clear user data and tokens
    clearTokens();
    setUser(null);
    
    toast({
      title: "Logged out",
      description: "You have been successfully logged out."
    });
    
    console.log('Logged out, user state cleared');
  };

  // Create an axios interceptor to handle token refreshes automatically
  useEffect(() => {
    // This is where you would set up an axios interceptor if you're using axios
    // Since we're using fetch in this example, we'll skip this part
    
    // Example with axios:
    axios.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;
        if (error.response.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;
          const success = await refreshUserToken();
          if (success) {
            originalRequest.headers.Authorization = `Bearer ${getAccessToken()}`;
            return axios(originalRequest);
          }
        }
        return Promise.reject(error);
      }
    );
  }, []);

  // Log authentication state changes
  useEffect(() => {
    console.log('Auth state updated:', { user, isAuthenticated: !!user });
  }, [user]);

  return (
    <AuthContext.Provider 
      value={{ 
        user, 
        isAuthenticated: !!user,
        isLoading,
        login, 
        register,
        logout 
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;
