import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Camera, MapPin, Plus } from "lucide-react";
import Layout from "@/components/Layout";
import TourMap from "@/components/TourMap";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Scene, Tour, listTours } from "@/services/tourService";

const Index = () => {
  const [tours, setTours] = useState<Tour[]>([]);
  const [selectedTour, setSelectedTour] = useState<Tour | null>(null);
  const [selectedScene, setSelectedScene] = useState<Scene | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const navigate = useNavigate();

  const loadTours = useCallback(async (search = "") => {
    setLoading(true);
    try {
      const data = await listTours({ search });
      setTours(data.results);
      const first = data.results[0] || null;
      setSelectedTour(first);
      setSelectedScene(first?.scenes[0] || null);
    } catch (error) {
      toast({
        title: "Tours could not load",
        description: error instanceof Error ? error.message : "Check that the backend is running.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadTours();
  }, [loadTours]);

  const selectTour = (tour: Tour) => {
    setSelectedTour(tour);
    setSelectedScene(tour.scenes[0] || null);
  };

  return (
    <Layout onSearch={(query) => void loadTours(query)}>
      <section className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-5">
          <div className="rounded-md border bg-white p-6">
            <Badge className="mb-4 bg-tour-accent text-slate-950 hover:bg-tour-accent">360 tour workspace</Badge>
            <h1 className="text-4xl font-bold tracking-tight text-slate-950 md:text-5xl">Build, publish, and explore real panorama tours.</h1>
            <p className="mt-4 text-base text-slate-600">
              Upload equirectangular scenes, connect them with visual hotspots, attach map locations, and publish public walkthroughs from one creator flow.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button asChild>
                <Link to="/dashboard/tours/new">
                  <Plus className="mr-2 h-4 w-4" />
                  Create a tour
                </Link>
              </Button>
              <Button variant="outline" asChild>
                <Link to="/explore">
                  Explore tours
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>

          <div className="grid gap-3">
            {loading ? (
              Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-28 rounded-md" />)
            ) : tours.length === 0 ? (
              <Card>
                <CardContent className="p-5 text-sm text-slate-600">No published tours match that search yet.</CardContent>
              </Card>
            ) : (
              tours.slice(0, 4).map((tour) => (
                <button key={tour.id} onClick={() => selectTour(tour)} className={`rounded-md border bg-white p-4 text-left transition hover:border-tour-primary ${selectedTour?.id === tour.id ? "border-tour-primary shadow-sm" : ""}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-semibold text-slate-950">{tour.title}</h2>
                      <p className="mt-1 line-clamp-2 text-sm text-slate-600">{tour.description || "A creator-published 360 tour."}</p>
                    </div>
                    <Badge variant="outline">{tour.category || "Tour"}</Badge>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1"><Camera className="h-3 w-3" /> {tour.scene_count} scenes</span>
                    {tour.formatted_address && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" /> {tour.formatted_address}</span>}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="h-[430px]">
            <TourMap selectedTour={selectedTour} selectedScene={selectedScene} onSceneSelect={setSelectedScene} />
          </div>
          {selectedTour && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xl">{selectedTour.title}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-slate-600">{selectedScene ? `Ready at ${selectedScene.title}` : "Open the tour to start at the first scene."}</p>
                <Button onClick={() => navigate(`/tour/${selectedTour.id}`)}>
                  Start tour
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </section>
    </Layout>
  );
};

export default Index;
