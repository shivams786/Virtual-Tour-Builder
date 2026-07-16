import { Navigate, useLocation } from "react-router-dom";
import Layout from "@/components/Layout";
import AuthForms from "@/components/AuthForms";
import { useAuth } from "@/contexts/AuthContext";

const Auth = () => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || "/dashboard";

  if (isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  return (
    <Layout>
      <div className="mx-auto flex max-w-3xl flex-col items-center justify-center py-10">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold">Sign in to build immersive tours</h1>
          <p className="mt-2 text-sm text-slate-600">Creator tools are protected; public tours stay open to visitors.</p>
        </div>
        <AuthForms onSuccess={() => {}} defaultTab={location.pathname === "/register" ? "signup" : "signin"} />
      </div>
    </Layout>
  );
};

export default Auth;
