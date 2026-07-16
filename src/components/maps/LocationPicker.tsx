import { useEffect, useRef, useState } from "react";
import { ExternalLink, MapPin, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useGoogleMapsKey } from "@/providers/GoogleMapsKeyProvider";

export interface LocationValue {
  location_lat: string | null;
  location_lng: string | null;
  formatted_address: string;
}

interface LocationPickerProps {
  value: LocationValue;
  onChange: (value: LocationValue) => void;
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

export const LocationPicker = ({ value, onChange }: LocationPickerProps) => {
  const { apiKey, isConfigured } = useGoogleMapsKey();
  const mapRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [mapError, setMapError] = useState("");

  useEffect(() => {
    if (!isConfigured || !mapRef.current) {
      return;
    }

    let marker: google.maps.Marker | null = null;
    let autocomplete: google.maps.places.Autocomplete | null = null;

    loadGoogleMaps(apiKey)
      .then(() => {
        const start = {
          lat: Number(value.location_lat || 40.7128),
          lng: Number(value.location_lng || -74.006),
        };
        const map = new google.maps.Map(mapRef.current!, {
          center: start,
          zoom: value.location_lat ? 15 : 11,
          mapTypeControl: false,
          streetViewControl: false,
        });
        marker = new google.maps.Marker({
          map,
          position: start,
          draggable: true,
          title: "Tour location",
        });

        const applyLocation = (lat: number, lng: number, address = value.formatted_address) => {
          onChange({ location_lat: lat.toFixed(6), location_lng: lng.toFixed(6), formatted_address: address });
        };

        marker.addListener("dragend", () => {
          const position = marker?.getPosition();
          if (position) {
            applyLocation(position.lat(), position.lng());
          }
        });

        if (searchRef.current) {
          autocomplete = new google.maps.places.Autocomplete(searchRef.current, { fields: ["formatted_address", "geometry", "name"] });
          autocomplete.addListener("place_changed", () => {
            const place = autocomplete?.getPlace();
            const location = place?.geometry?.location;
            if (!location) {
              return;
            }
            const lat = location.lat();
            const lng = location.lng();
            marker?.setPosition({ lat, lng });
            map.panTo({ lat, lng });
            map.setZoom(16);
            applyLocation(lat, lng, place.formatted_address || place.name || "");
          });
        }
      })
      .catch((error) => setMapError(error.message));

    return () => {
      marker?.setMap(null);
      google.maps.event.clearInstanceListeners(autocomplete || {});
    };
  }, [apiKey, isConfigured, onChange, value.formatted_address, value.location_lat, value.location_lng]);

  const mapsHref =
    value.location_lat && value.location_lng
      ? `https://www.google.com/maps/search/?api=1&query=${value.location_lat},${value.location_lng}`
      : "";

  if (!isConfigured) {
    return (
      <div className="rounded-md border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-600">
        <div className="mb-3 flex items-center gap-2 font-medium text-slate-800">
          <MapPin className="h-4 w-4 text-tour-primary" />
          Location
        </div>
        Add a Google Maps JavaScript API key in `VITE_GOOGLE_MAPS_API_KEY` to enable search and draggable markers.
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Input value={value.location_lat || ""} onChange={(event) => onChange({ ...value, location_lat: event.target.value })} placeholder="Latitude" />
          <Input value={value.location_lng || ""} onChange={(event) => onChange({ ...value, location_lng: event.target.value })} placeholder="Longitude" />
        </div>
        <Input className="mt-3" value={value.formatted_address || ""} onChange={(event) => onChange({ ...value, formatted_address: event.target.value })} placeholder="Formatted address" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor="location-search">Location search</Label>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input ref={searchRef} id="location-search" className="pl-9" placeholder="Search for an address or place" />
        </div>
      </div>
      {mapError ? (
        <div className="rounded-md border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{mapError}</div>
      ) : (
        <div ref={mapRef} className="h-72 rounded-md border" />
      )}
      {mapsHref && (
        <Button variant="outline" type="button" asChild>
          <a href={mapsHref} target="_blank" rel="noreferrer">
            <ExternalLink className="mr-2 h-4 w-4" />
            Open in Google Maps
          </a>
        </Button>
      )}
    </div>
  );
};
