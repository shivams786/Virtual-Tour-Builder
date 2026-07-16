import { useEffect, useRef, useState } from "react";
import { ExternalLink, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useGoogleMapsKey } from "@/providers/GoogleMapsKeyProvider";
import { Scene, Tour } from "@/services/tourService";

interface TourMapProps {
  selectedTour: Tour | null;
  selectedScene: Scene | null;
  onSceneSelect: (scene: Scene) => void;
}

const loadGoogleMaps = (apiKey: string) => {
  if (window.google?.maps) {
    return Promise.resolve();
  }
  return new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>("script[data-google-maps]");
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Google Maps failed to load.")));
      return;
    }
    const script = document.createElement("script");
    script.dataset.googleMaps = "true";
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places`;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Google Maps failed to load."));
    document.head.appendChild(script);
  });
};

const fallbackCenter = (tour: Tour) => ({
  lat: Number(tour.location_lat || tour.scenes.find((scene) => scene.location_lat)?.location_lat || 40.7128),
  lng: Number(tour.location_lng || tour.scenes.find((scene) => scene.location_lng)?.location_lng || -74.006),
});

const TourMap = ({ selectedTour, selectedScene, onSceneSelect }: TourMapProps) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const { apiKey, isConfigured } = useGoogleMapsKey();
  const [error, setError] = useState("");

  useEffect(() => {
    if (!selectedTour || !isConfigured || !mapRef.current) {
      return;
    }

    const markers: google.maps.Marker[] = [];
    let path: google.maps.Polyline | null = null;

    loadGoogleMaps(apiKey)
      .then(() => {
        const map = new google.maps.Map(mapRef.current!, {
          center: fallbackCenter(selectedTour),
          zoom: 13,
          mapTypeControl: false,
          streetViewControl: false,
        });
        const bounds = new google.maps.LatLngBounds();
        selectedTour.scenes.forEach((scene, index) => {
          const lat = Number(scene.location_lat || selectedTour.location_lat);
          const lng = Number(scene.location_lng || selectedTour.location_lng);
          if (Number.isNaN(lat) || Number.isNaN(lng)) {
            return;
          }
          const position = { lat, lng };
          bounds.extend(position);
          const marker = new google.maps.Marker({
            map,
            position,
            label: String(index + 1),
            title: scene.title,
            icon: {
              path: google.maps.SymbolPath.CIRCLE,
              fillColor: selectedScene?.id === scene.id ? "#f97316" : "#0f766e",
              fillOpacity: 1,
              strokeColor: "#ffffff",
              strokeWeight: 2,
              scale: 9,
            },
          });
          marker.addListener("click", () => onSceneSelect(scene));
          markers.push(marker);
        });
        if (!bounds.isEmpty()) {
          map.fitBounds(bounds);
        }
        const line = selectedTour.scenes
          .map((scene) => ({ lat: Number(scene.location_lat || selectedTour.location_lat), lng: Number(scene.location_lng || selectedTour.location_lng) }))
          .filter((point) => !Number.isNaN(point.lat) && !Number.isNaN(point.lng));
        if (line.length > 1) {
          path = new google.maps.Polyline({ path: line, strokeColor: "#2563eb", strokeWeight: 3 });
          path.setMap(map);
        }
      })
      .catch((mapError) => setError(mapError.message));

    return () => {
      markers.forEach((marker) => marker.setMap(null));
      path?.setMap(null);
    };
  }, [apiKey, isConfigured, onSceneSelect, selectedScene?.id, selectedTour]);

  if (!selectedTour) {
    return (
      <Card className="h-full">
        <CardContent className="flex h-full min-h-[280px] items-center justify-center text-sm text-slate-600">
          Select a tour to view its location.
        </CardContent>
      </Card>
    );
  }

  const mapsHref =
    selectedTour.location_lat && selectedTour.location_lng
      ? `https://www.google.com/maps/search/?api=1&query=${selectedTour.location_lat},${selectedTour.location_lng}`
      : "";

  if (!isConfigured) {
    return (
      <Card className="h-full">
        <CardContent className="flex h-full min-h-[280px] flex-col justify-center gap-4 p-5 text-sm text-slate-600">
          <div className="flex items-center gap-2 font-medium text-slate-900">
            <MapPin className="h-4 w-4 text-tour-primary" />
            {selectedTour.formatted_address || "Location ready for map setup"}
          </div>
          <p>Google Maps is optional for local development. Add `VITE_GOOGLE_MAPS_API_KEY` to enable the interactive map.</p>
          <div className="space-y-2">
            {selectedTour.scenes.map((scene, index) => (
              <button key={scene.id} className="block text-left text-slate-700 hover:text-slate-950" onClick={() => onSceneSelect(scene)}>
                {index + 1}. {scene.title}
              </button>
            ))}
          </div>
          {mapsHref && (
            <Button variant="outline" asChild>
              <a href={mapsHref} target="_blank" rel="noreferrer">
                <ExternalLink className="mr-2 h-4 w-4" />
                Open in Google Maps
              </a>
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full overflow-hidden">
      <CardContent className="h-full p-0">
        {error ? (
          <div className="flex h-full min-h-[280px] items-center justify-center p-5 text-sm text-destructive">{error}</div>
        ) : (
          <div ref={mapRef} className="h-full min-h-[320px] w-full" />
        )}
      </CardContent>
    </Card>
  );
};

export default TourMap;
