import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ExternalLink, Info, MapPin } from "lucide-react";
import Layout from "@/components/Layout";
import TourMap from "@/components/TourMap";
import { PanoramaViewer } from "@/components/viewer/PanoramaViewer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Hotspot, Scene, Tour, fetchTourById, searchTours } from "@/services/tourService";

const TourDetail = () => {
  const { id } = useParams<{ id: string }>();
  const [tour, setTour] = useState<Tour | null>(null);
  const [selectedScene, setSelectedScene] = useState<Scene | null>(null);
  const [selectedInfo, setSelectedInfo] = useState<Hotspot | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const navigate = useNavigate();

  const loadTour = useCallback(async () => {
    if (!id) {
      return;
    }
    setLoading(true);
    try {
      const data = await fetchTourById(id);
      setTour(data);
      setSelectedScene(data.scenes[0] || null);
    } catch (error) {
      toast({
        title: "Tour not found",
        description: error instanceof Error ? error.message : "This tour is private or unavailable.",
        variant: "destructive",
      });
      navigate("/explore");
    } finally {
      setLoading(false);
    }
  }, [id, navigate, toast]);

  useEffect(() => {
    void loadTour();
  }, [loadTour]);

  const mapsHref = useMemo(() => {
    if (!tour?.location_lat || !tour.location_lng) {
      return "";
    }
    return `https://www.google.com/maps/search/?api=1&query=${tour.location_lat},${tour.location_lng}`;
  }, [tour?.location_lat, tour?.location_lng]);

  const handleSearch = async (query: string) => {
    if (!query.trim()) {
      return;
    }
    const results = await searchTours(query);
    if (results[0]) {
      navigate(`/tour/${results[0].id}`);
    } else {
      toast({ title: "No tour found", description: `No published tours matched "${query}".` });
    }
  };

  if (loading) {
    return (
      <Layout>
        <Skeleton className="mb-4 h-10 w-48" />
        <Skeleton className="h-[520px] rounded-md" />
      </Layout>
    );
  }

  if (!tour) {
    return null;
  }

  return (
    <Layout onSearch={(query) => void handleSearch(query)}>
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <Button variant="outline" asChild>
          <Link to="/explore">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Explore
          </Link>
        </Button>
        <div className="text-left md:text-center">
          <h1 className="text-2xl font-bold">{tour.title}</h1>
          <div className="mt-1 flex flex-wrap gap-2 md:justify-center">
            <Badge variant="outline">{tour.category || "Tour"}</Badge>
            {tour.formatted_address && <Badge variant="secondary">{tour.formatted_address}</Badge>}
          </div>
        </div>
        {tour.can_edit ? (
          <Button asChild>
            <Link to={`/dashboard/tours/${tour.id}/edit`}>Edit tour</Link>
          </Button>
        ) : <span className="hidden w-24 md:block" />}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <PanoramaViewer
            scene={selectedScene}
            scenes={tour.scenes}
            onNavigate={(sceneId) => {
              const next = tour.scenes.find((scene) => scene.id === sceneId);
              if (next) {
                setSelectedScene(next);
                setSelectedInfo(null);
              }
            }}
            onHotspotSelect={(hotspot) => {
              if (hotspot.kind === "information") {
                setSelectedInfo(hotspot);
              }
            }}
            heightClassName="h-[560px]"
          />

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {tour.scenes.map((scene, index) => (
              <button
                key={scene.id}
                onClick={() => {
                  setSelectedScene(scene);
                  setSelectedInfo(null);
                }}
                className={`rounded-md border bg-white p-3 text-left text-sm transition hover:border-tour-primary ${selectedScene?.id === scene.id ? "border-tour-primary shadow-sm" : ""}`}
              >
                <span className="text-xs font-medium text-slate-500">Scene {index + 1}</span>
                <p className="font-semibold text-slate-950">{scene.title}</p>
                <p className="mt-1 line-clamp-2 text-slate-600">{scene.description || "360-degree panorama scene"}</p>
              </button>
            ))}
          </div>
        </div>

        <aside className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{selectedScene?.title || "Tour scenes"}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-slate-600">
              <p>{selectedScene?.description || tour.description || "Select a scene to begin the walkthrough."}</p>
              {selectedInfo && (
                <div className="rounded-md border bg-slate-50 p-3">
                  <div className="mb-1 flex items-center gap-2 font-medium text-slate-900">
                    <Info className="h-4 w-4 text-tour-primary" />
                    {selectedInfo.label}
                  </div>
                  <p>{selectedInfo.body || "No additional note was added for this hotspot."}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="h-80">
            <TourMap selectedTour={tour} selectedScene={selectedScene} onSceneSelect={setSelectedScene} />
          </div>

          {(tour.formatted_address || mapsHref) && (
            <Card>
              <CardContent className="space-y-3 p-4 text-sm text-slate-600">
                {tour.formatted_address && (
                  <p className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-tour-primary" />
                    {tour.formatted_address}
                  </p>
                )}
                {mapsHref && (
                  <Button variant="outline" size="sm" asChild>
                    <a href={mapsHref} target="_blank" rel="noreferrer">
                      <ExternalLink className="mr-2 h-4 w-4" />
                      Open in Google Maps
                    </a>
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </aside>
      </div>
    </Layout>
  );
};

export default TourDetail;
