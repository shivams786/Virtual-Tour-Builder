
import React from 'react';
import { Navigate } from 'react-router-dom';
import Layout from '@/components/Layout';
import AuthForms from '@/components/AuthForms';
import { useAuth } from '@/contexts/AuthContext';

const Auth = () => {
  const { isAuthenticated } = useAuth();
  
  // Redirect to home if already authenticated
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  
  const handleSearch = (query: string) => {
    console.log('Search query in Auth page:', query);
  };
  
  return (
    <Layout onSearch={handleSearch}>
      <div className="flex flex-col items-center justify-center py-8">
        <h1 className="text-3xl font-bold text-center mb-8 text-tour-primary">
          Welcome to Virtual Tour Builder
        </h1>
        <AuthForms />
      </div>
    </Layout>
  );
};

export default Auth;
