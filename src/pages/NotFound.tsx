import { Link } from "react-router-dom";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";

const NotFound = () => (
  <Layout>
    <div className="mx-auto flex min-h-[50vh] max-w-lg flex-col items-center justify-center text-center">
      <p className="text-sm font-medium text-tour-primary">404</p>
      <h1 className="mt-2 text-3xl font-bold">That tour path is not available</h1>
      <p className="mt-3 text-sm text-slate-600">The page may be private, unpublished, or moved.</p>
      <Button asChild className="mt-6">
        <Link to="/explore">Explore public tours</Link>
      </Button>
    </div>
  </Layout>
);

export default NotFound;
