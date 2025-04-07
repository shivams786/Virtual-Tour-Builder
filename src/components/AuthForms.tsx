import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface AuthFormProps {
  onSuccess?: () => void;
  defaultTab?: string;
}

type SignInFormData = {
  email: string;
  password: string;
};

type SignUpFormData = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  confirmPassword: string;
};

const AuthForms = ({ onSuccess, defaultTab = "signin" }: AuthFormProps) => {
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isSigningUp, setIsSigningUp] = useState(false);
  const [passwordMatch, setPasswordMatch] = useState(true);
  const { login, register, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  
  const signinForm = useForm<SignInFormData>();
  const signupForm = useForm<SignUpFormData>();
  
  const handleSignIn = async (data: SignInFormData) => {
    setIsSigningIn(true);
    try {
      console.log('Attempting to sign in with:', data.email);
      const success = await login(data.email, data.password);
      console.log('Sign in result:', success);
      
      if (success) {
        if (onSuccess) {
          onSuccess();
        } else {
          // Redirect to home page if onSuccess is not provided
          navigate('/');
        }
      }
    } finally {
      setIsSigningIn(false);
    }
  };
  
  const handleSignUp = async (data: SignUpFormData) => {
    if (data.password !== data.confirmPassword) {
      setPasswordMatch(false);
      return;
    }
    
    setPasswordMatch(true);
    setIsSigningUp(true);
    
    try {
      console.log('Attempting to register with:', data.email);
      // Combine first name and last name
      const fullName = `${data.firstName} ${data.lastName}`.trim();
      const success = await register(data.email, data.password, fullName);      
      console.log('Registration result:', success);
      
      if (success) {
        if (onSuccess) {
          onSuccess();
        } else {
          // Redirect to home page if onSuccess is not provided
          navigate('/');
        }
      }
    } finally {
      setIsSigningUp(false);
    }
  };
  
  return (
    <Card className="w-full max-w-md mx-auto shadow-xl border-tour-primary/20">
      <Tabs defaultValue={defaultTab} className="w-full">
        <TabsList className="grid grid-cols-2">
          <TabsTrigger value="signin">Sign In</TabsTrigger>
          <TabsTrigger value="signup">Sign Up</TabsTrigger>
        </TabsList>
        
        {/* Sign In Form */}
        <TabsContent value="signin">
          <form onSubmit={signinForm.handleSubmit(handleSignIn)}>
            <CardHeader>
              <CardTitle>Welcome Back</CardTitle>
              <CardDescription>Sign in to your account to continue</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="signin-email">Email</Label>
                <Input 
                  id="signin-email" 
                  type="email" 
                  placeholder="your@email.com" 
                  {...signinForm.register('email', { required: true })}
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="signin-password">Password</Label>
                </div>
                <Input 
                  id="signin-password" 
                  type="password" 
                  placeholder="••••••••" 
                  {...signinForm.register('password', { required: true })}
                />
              </div>
            </CardContent>
            <CardFooter>
              <Button 
                type="submit" 
                className="w-full bg-tour-primary hover:bg-tour-secondary" 
                disabled={isSigningIn}
              >
                {isSigningIn ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  'Sign In'
                )}
              </Button>
            </CardFooter>
          </form>
        </TabsContent>
        
        {/* Sign Up Form */}
        <TabsContent value="signup">
          <form onSubmit={signupForm.handleSubmit(handleSignUp)}>
            <CardHeader>
              <CardTitle>Create an Account</CardTitle>
              <CardDescription>Sign up to start creating tours</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="signup-firstname">First Name</Label>
                  <Input 
                    id="signup-firstname" 
                    placeholder="John" 
                    {...signupForm.register('firstName', { required: true })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-lastname">Last Name</Label>
                  <Input 
                    id="signup-lastname" 
                    placeholder="Doe" 
                    {...signupForm.register('lastName')}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="signup-email">Email</Label>
                <Input 
                  id="signup-email" 
                  type="email" 
                  placeholder="your@email.com" 
                  {...signupForm.register('email', { required: true })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="signup-password">Password</Label>
                <Input 
                  id="signup-password" 
                  type="password" 
                  placeholder="••••••••" 
                  {...signupForm.register('password', { required: true, minLength: 6 })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="signup-confirm-password">Confirm Password</Label>
                <Input 
                  id="signup-confirm-password" 
                  type="password" 
                  placeholder="••••••••" 
                  {...signupForm.register('confirmPassword', { required: true })}
                />
                {!passwordMatch && (
                  <p className="text-destructive text-sm mt-1">Passwords do not match</p>
                )}
              </div>
            </CardContent>
            <CardFooter>
              <Button 
                type="submit" 
                className="w-full bg-tour-primary hover:bg-tour-secondary" 
                disabled={isSigningUp}
              >
                {isSigningUp ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating account...
                  </>
                ) : (
                  'Sign Up'
                )}
              </Button>
            </CardFooter>
          </form>
        </TabsContent>
      </Tabs>
    </Card>
  );
};

export default AuthForms;
