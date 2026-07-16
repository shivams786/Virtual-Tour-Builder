import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Camera, Edit, Eye, Plus, Trash2 } from "lucide-react";
import Layout from "@/components/Layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Tour, deleteTour, listMyTours, publishTour, unpublishTour } from "@/services/tourService";

const Dashboard = () => {
  const [tours, setTours] = useState<Tour[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listMyTours();
      setTours(data.results);
    } catch (error) {
      toast({
        title: "Dashboard could not load",
        description: error instanceof Error ? error.message : "Sign in again and retry.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const togglePublish = async (tour: Tour) => {
    try {
      const updated = tour.status === "published" ? await unpublishTour(tour.id) : await publishTour(tour.id);
      setTours((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      toast({ title: updated.status === "published" ? "Tour published" : "Tour returned to draft" });
    } catch (error) {
      toast({
        title: "Publishing failed",
        description: error instanceof Error ? error.message : "Add at least one validated panorama scene first.",
        variant: "destructive",
      });
    }
  };

  const remove = async (tour: Tour) => {
    if (!window.confirm(`Delete "${tour.title}" and its scenes?`)) {
      return;
    }
    await deleteTour(tour.id);
    setTours((current) => current.filter((item) => item.id !== tour.id));
    toast({ title: "Tour deleted" });
  };

  return (
    <Layout>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Creator dashboard</h1>
          <p className="text-sm text-slate-600">Manage drafts, upload panoramas, connect scenes, and publish public tours.</p>
        </div>
        <Button asChild>
          <Link to="/dashboard/tours/new">
            <Plus className="mr-2 h-4 w-4" />
            New tour
          </Link>
        </Button>
      </div>

      <div className="grid gap-4">
        {loading ? (
          Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-36 rounded-md" />)
        ) : tours.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-start gap-4 p-6 text-sm text-slate-600">
              <p>Your workspace is empty. Create a tour, add a scene, upload a panorama, then publish when it is ready.</p>
              <Button asChild>
                <Link to="/dashboard/tours/new">
                  <Plus className="mr-2 h-4 w-4" />
                  Create first tour
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          tours.map((tour) => (
            <Card key={tour.id}>
              <CardHeader className="pb-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <CardTitle>{tour.title}</CardTitle>
                    <p className="mt-1 line-clamp-2 text-sm text-slate-600">{tour.description || "No description added yet."}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant={tour.status === "published" ? "default" : "secondary"}>{tour.status}</Badge>
                    <Badge variant="outline">{tour.visibility}</Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap gap-4 text-sm text-slate-600">
                  <span className="inline-flex items-center gap-1"><Camera className="h-4 w-4" /> {tour.scene_count} scenes</span>
                  <span>{tour.category || "Uncategorized"}</span>
                  {tour.formatted_address && <span>{tour.formatted_address}</span>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" asChild>
                    <Link to={`/tour/${tour.id}`}>
                      <Eye className="mr-2 h-4 w-4" />
                      Preview
                    </Link>
                  </Button>
                  <Button variant="outline" asChild>
                    <Link to={`/dashboard/tours/${tour.id}/edit`}>
                      <Edit className="mr-2 h-4 w-4" />
                      Edit
                    </Link>
                  </Button>
                  <Button variant={tour.status === "published" ? "secondary" : "default"} onClick={() => void togglePublish(tour)}>
                    {tour.status === "published" ? "Unpublish" : "Publish"}
                  </Button>
                  <Button variant="ghost" className="text-destructive hover:text-destructive" onClick={() => void remove(tour)}>
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </Layout>
  );
};

export default Dashboard;
