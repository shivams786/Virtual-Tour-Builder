import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Camera, MapPin } from "lucide-react";
import Layout from "@/components/Layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Tour, listTours } from "@/services/tourService";

const Explore = () => {
  const [tours, setTours] = useState<Tour[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const load = useCallback(async (search = "") => {
    setLoading(true);
    setQuery(search);
    try {
      const data = await listTours({ search });
      setTours(data.results);
    } catch (error) {
      toast({
        title: "Explore failed to load",
        description: error instanceof Error ? error.message : "Check the API server and try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void load("");
  }, [load]);

  return (
    <Layout onSearch={(search) => void load(search)}>
      <div className="mb-5 flex flex-col gap-2">
        <h1 className="text-3xl font-bold">Explore published tours</h1>
        <p className="text-sm text-slate-600">Search public walkthroughs by title, category, location, or scene name.</p>
      </div>

      {query && <Badge variant="secondary" className="mb-4">Search: {query}</Badge>}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {loading ? (
          Array.from({ length: 6 }).map((_, index) => <Skeleton key={index} className="h-48 rounded-md" />)
        ) : tours.length === 0 ? (
          <Card className="md:col-span-2 xl:col-span-3">
            <CardContent className="p-6 text-sm text-slate-600">No public tours match the current search.</CardContent>
          </Card>
        ) : (
          tours.map((tour) => (
            <Card key={tour.id} className="overflow-hidden">
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <CardTitle className="text-xl">{tour.title}</CardTitle>
                  <Badge variant="outline">{tour.category || "Tour"}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="line-clamp-3 text-sm text-slate-600">{tour.description || "Open this 360-degree walkthrough."}</p>
                <div className="flex flex-wrap gap-4 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1"><Camera className="h-3 w-3" /> {tour.scene_count} scenes</span>
                  {tour.formatted_address && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" /> {tour.formatted_address}</span>}
                </div>
                <Button asChild className="w-full">
                  <Link to={`/tour/${tour.id}`}>Open tour</Link>
                </Button>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </Layout>
  );
};

export default Explore;
