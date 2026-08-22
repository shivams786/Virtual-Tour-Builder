import { Navigate, Route, BrowserRouter as Router, Routes, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import AuthProvider, { useAuth } from "@/contexts/AuthContext";
import { GoogleMapsKeyProvider } from "@/providers/GoogleMapsKeyProvider";
import Index from "@/pages/Index";
import Explore from "@/pages/Explore";
import TourDetail from "@/pages/TourDetail";
import Auth from "@/pages/Auth";
import NotFound from "@/pages/NotFound";
import Dashboard from "@/pages/creator/Dashboard";
import TourEditor from "@/pages/creator/TourEditor";
import AdminPanel from "@/pages/AdminPanel";

const queryClient = new QueryClient();

const ProtectedRoute = ({ children }: { children: JSX.Element }) => {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">Checking your session...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth" state={{ from: location.pathname }} replace />;
  }

  return children;
};

const AppRoutes = () => (
  <Routes>
    <Route path="/" element={<Index />} />
    <Route path="/explore" element={<Explore />} />
    <Route path="/tour/:id" element={<TourDetail />} />
    <Route path="/auth" element={<Auth />} />
    <Route path="/login" element={<Auth />} />
    <Route path="/register" element={<Auth />} />
    <Route
      path="/admin"
      element={
        <ProtectedRoute>
          <AdminPanel />
        </ProtectedRoute>
      }
    />
    <Route
      path="/dashboard"
      element={
        <ProtectedRoute>
          <Dashboard />
        </ProtectedRoute>
      }
    />
    <Route
      path="/dashboard/tours/new"
      element={
        <ProtectedRoute>
          <TourEditor />
        </ProtectedRoute>
      }
    />
    <Route
      path="/dashboard/tours/:id/edit"
      element={
        <ProtectedRoute>
          <TourEditor />
        </ProtectedRoute>
      }
    />
    <Route path="*" element={<NotFound />} />
  </Routes>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AuthProvider>
        <GoogleMapsKeyProvider>
          <Router>
            <AppRoutes />
          </Router>
        </GoogleMapsKeyProvider>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
