import React, { useEffect, useRef, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { useGoogleMapsKey, GoogleMapsKeyGate } from '@/providers/GoogleMapsKeyProvider';
import { useToast } from '@/hooks/use-toast';

declare global {
  interface Window {
    initMap: () => void;
  }
}

interface Point {
  id: string;
  name: string;
  position: {
    lat: number;
    lng: number;
  };
  description: string;
  facts: string[];
}

interface Tour {
  id: string;
  name: string;
  points: Point[];
}

interface TourMapProps {
  selectedTour: Tour | null;
  selectedPoint: Point | null;
  onPointSelect: (point: Point) => void;
  customLocation?: {
    name: string;
    position: {
      lat: number;
      lng: number;
    };
  };
}

const TourMapContent = ({ selectedTour, selectedPoint, onPointSelect, customLocation }: TourMapProps) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [markers, setMarkers] = useState<google.maps.Marker[]>([]);
  const [path, setPath] = useState<google.maps.Polyline | null>(null);
  const [isGoogleMapsLoaded, setIsGoogleMapsLoaded] = useState(false);
  const [userLocationLoaded, setUserLocationLoaded] = useState(false);
  const { apiKey } = useGoogleMapsKey();
  const { toast } = useToast();
  const customMarkerRef = useRef<google.maps.Marker | null>(null);

  useEffect(() => {
    // Load Google Maps API
    if (!window.google && apiKey) {
      const googleMapsScript = document.createElement('script');
      googleMapsScript.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&callback=initMap`;
      googleMapsScript.async = true;
      googleMapsScript.defer = true;
      
      window.initMap = () => {
        setIsGoogleMapsLoaded(true);
      };
      
      document.body.appendChild(googleMapsScript);
      
      return () => {
        // Clean up
        document.body.removeChild(googleMapsScript);
        delete window.initMap;
      };
    } else if (window.google) {
      setIsGoogleMapsLoaded(true);
    }
  }, [apiKey]);
  
  useEffect(() => {
    if (!isGoogleMapsLoaded || !mapRef.current) return;
    
    const mapOptions = {
      center: { lat: 40.7128, lng: -74.0060 }, // Default to NYC
      zoom: 14,
      mapTypeId: google.maps.MapTypeId.ROADMAP,
      fullscreenControl: false,
      mapTypeControl: false,
      streetViewControl: false,
      styles: [
        {
          featureType: "poi",
          elementType: "labels",
          stylers: [{ visibility: "off" }]
        }
      ]
    };
    
    const newMap = new google.maps.Map(mapRef.current, mapOptions);
    setMap(newMap);
    
    // Get user's location if not already loaded
    if (!userLocationLoaded && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const userLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          
          // Center map on user's location
          newMap.setCenter(userLocation);
          
          // Add marker for user's location
          const userMarker = new google.maps.Marker({
            position: userLocation,
            map: newMap,
            icon: {
              path: google.maps.SymbolPath.CIRCLE,
              fillColor: '#4285F4',
              fillOpacity: 1,
              strokeWeight: 2,
              strokeColor: '#FFFFFF',
              scale: 8
            },
            title: 'Your Location'
          });
          
          setUserLocationLoaded(true);
          
          // Display a success toast
          toast({
            title: "Location found",
            description: "Map centered on your current location",
          });
        },
        (error) => {
          console.error("Error getting user location:", error);
          toast({
            title: "Location access denied",
            description: "Please allow location access to see nearby tours",
            variant: "destructive",
          });
        }
      );
    }
    
  }, [isGoogleMapsLoaded, toast, userLocationLoaded]);

  // Handle custom location updates
  useEffect(() => {
    if (!map || !customLocation || !isGoogleMapsLoaded) return;
    
    // Clear previous custom marker if it exists
    if (customMarkerRef.current) {
      customMarkerRef.current.setMap(null);
    }
    
    // Create new marker for selected location
    const marker = new google.maps.Marker({
      position: customLocation.position,
      map: map,
      title: customLocation.name,
      animation: google.maps.Animation.DROP,
      icon: {
        path: google.maps.SymbolPath.CIRCLE,
        fillColor: '#4CAF50',
        fillOpacity: 1,
        strokeWeight: 2,
        strokeColor: '#FFFFFF',
        scale: 10
      }
    });
    
    customMarkerRef.current = marker;
    
    // Center the map on the selected location
    map.setCenter(customLocation.position);
    map.setZoom(15);
    
    // Add info window
    const infoWindow = new google.maps.InfoWindow({
      content: `<div style="padding: 8px; max-width: 200px;">
                  <h4 style="margin: 0 0 8px; font-weight: bold;">${customLocation.name}</h4>
                  <p style="margin: 0; font-size: 12px;">Selected location</p>
                </div>`
    });
    
    marker.addListener('click', () => {
      infoWindow.open(map, marker);
    });
    
    // Automatically open info window
    infoWindow.open(map, marker);
    
  }, [map, customLocation, isGoogleMapsLoaded]);

  useEffect(() => {
    if (!map || !selectedTour || !isGoogleMapsLoaded) return;

    // Clear existing markers
    markers.forEach(marker => marker.setMap(null));
    if (path) path.setMap(null);

    // Add markers for each point in the tour
    const newMarkers = selectedTour.points.map((point, index) => {
      const marker = new google.maps.Marker({
        position: point.position,
        map: map,
        title: point.name,
        label: (index + 1).toString(),
        animation: google.maps.Animation.DROP,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          fillColor: selectedPoint?.id === point.id ? '#FFD700' : '#ea384c',
          fillOpacity: 1,
          strokeWeight: 2,
          strokeColor: '#FFFFFF',
          scale: 8
        }
      });

      marker.addListener('click', () => {
        onPointSelect(point);
      });

      return marker;
    });
    setMarkers(newMarkers);

    // Create path between points
    const pathCoordinates = selectedTour.points.map(point => point.position);
    const tourPath = new google.maps.Polyline({
      path: pathCoordinates,
      geodesic: true,
      strokeColor: '#9b87f5',
      strokeOpacity: 1.0,
      strokeWeight: 3,
    });
    tourPath.setMap(map);
    setPath(tourPath);

    // Center and zoom the map to fit all markers
    if (pathCoordinates.length > 0) {
      const bounds = new google.maps.LatLngBounds();
      pathCoordinates.forEach(coord => {
        bounds.extend(coord);
      });
      map.fitBounds(bounds);
      
      // Add some padding
      google.maps.event.addListenerOnce(map, 'bounds_changed', () => {
        map.setZoom(Math.min(15, map.getZoom() || 15));
      });
    }
  }, [map, selectedTour, selectedPoint, markers, onPointSelect, isGoogleMapsLoaded]);

  return (
    <div ref={mapRef} className="w-full h-full min-h-[500px]" />
  );
};

const TourMap = (props: TourMapProps) => {
  return (
    <Card className="h-full overflow-hidden">
      <CardContent className="p-0 h-full">
          <TourMapContent {...props} />
      </CardContent>
    </Card>
  );
};

export default TourMap;
