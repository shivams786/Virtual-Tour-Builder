import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/contexts/AuthContext";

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
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const signinForm = useForm<SignInFormData>();
  const signupForm = useForm<SignUpFormData>();

  const finish = () => {
    onSuccess?.();
    navigate("/dashboard");
  };

  const handleSignIn = async (data: SignInFormData) => {
    setIsSigningIn(true);
    try {
      if (await login(data.email, data.password)) {
        finish();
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
      const fullName = `${data.firstName} ${data.lastName}`.trim();
      if (await register(data.email, data.password, fullName)) {
        finish();
      }
    } finally {
      setIsSigningUp(false);
    }
  };

  return (
    <Card className="w-full max-w-md border-slate-200 shadow-sm">
      <Tabs defaultValue={defaultTab} className="w-full">
        <TabsList className="grid grid-cols-2">
          <TabsTrigger value="signin">Sign in</TabsTrigger>
          <TabsTrigger value="signup">Register</TabsTrigger>
        </TabsList>

        <TabsContent value="signin">
          <form onSubmit={signinForm.handleSubmit(handleSignIn)}>
            <CardHeader>
              <CardTitle>Welcome back</CardTitle>
              <CardDescription>Use your creator account to manage tours.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="signin-email">Email</Label>
                <Input id="signin-email" type="email" placeholder="creator@example.com" {...signinForm.register("email", { required: true })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="signin-password">Password</Label>
                <Input id="signin-password" type="password" placeholder="Enter your password" {...signinForm.register("password", { required: true })} />
              </div>
            </CardContent>
            <CardFooter>
              <Button type="submit" className="w-full" disabled={isSigningIn}>
                {isSigningIn && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Sign in
              </Button>
            </CardFooter>
          </form>
        </TabsContent>

        <TabsContent value="signup">
          <form onSubmit={signupForm.handleSubmit(handleSignUp)}>
            <CardHeader>
              <CardTitle>Create a creator account</CardTitle>
              <CardDescription>Registration signs you in and opens the dashboard.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="signup-firstname">First name</Label>
                  <Input id="signup-firstname" {...signupForm.register("firstName", { required: true })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-lastname">Last name</Label>
                  <Input id="signup-lastname" {...signupForm.register("lastName")} />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="signup-email">Email</Label>
                <Input id="signup-email" type="email" {...signupForm.register("email", { required: true })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="signup-password">Password</Label>
                <Input id="signup-password" type="password" {...signupForm.register("password", { required: true, minLength: 8 })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="signup-confirm-password">Confirm password</Label>
                <Input id="signup-confirm-password" type="password" {...signupForm.register("confirmPassword", { required: true })} />
                {!passwordMatch && <p className="text-sm text-destructive">Passwords must match.</p>}
              </div>
            </CardContent>
            <CardFooter>
              <Button type="submit" className="w-full" disabled={isSigningUp}>
                {isSigningUp && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create account
              </Button>
            </CardFooter>
          </form>
        </TabsContent>
      </Tabs>
    </Card>
  );
};

export default AuthForms;
