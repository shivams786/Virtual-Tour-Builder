import React, { useEffect, useRef, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { useGoogleMapsKey, GoogleMapsKeyGate } from '@/providers/GoogleMapsKeyProvider';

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

interface StreetViewContentProps {
  point: Point | null;
}

const StreetViewContent = ({ point }: StreetViewContentProps) => {
  const streetViewRef = useRef<HTMLDivElement>(null);
  const panoramaRef = useRef<google.maps.StreetViewPanorama | null>(null);
  const [isGoogleMapsLoaded, setIsGoogleMapsLoaded] = useState(false);
  const { apiKey } = useGoogleMapsKey();
  
  useEffect(() => {
    // Ensure we're not duplicating the Google Maps loading logic
    // This component assumes Google Maps is loaded by TourMap or will load it if needed
    if (window.google && window.google.maps) {
      setIsGoogleMapsLoaded(true);
    } else if (apiKey) {
      // If TourMap hasn't loaded Google Maps yet, we'll load it here
      const checkGoogleMapsLoaded = setInterval(() => {
        if (window.google && window.google.maps) {
          setIsGoogleMapsLoaded(true);
          clearInterval(checkGoogleMapsLoaded);
        }
      }, 100);
      
      return () => clearInterval(checkGoogleMapsLoaded);
    }
  }, [apiKey]);
  
  useEffect(() => {
    if (!point || !streetViewRef.current || !isGoogleMapsLoaded) return;
    
    const panorama = new google.maps.StreetViewPanorama(
      streetViewRef.current,
      {
        position: point.position,
        pov: {
          heading: 34,
          pitch: 10,
        },
        zoom: 1,
        addressControl: false,
        showRoadLabels: false,
        fullscreenControl: false,
      }
    );
    
    panoramaRef.current = panorama;
    
    return () => {
      // Cleanup if needed
    };
  }, [point, isGoogleMapsLoaded]);
  
  if (!point) {
    return (
      <Card className="h-full flex items-center justify-center">
        <CardContent className="py-12 text-center text-gray-500">
          <p>Select a point of interest from the map to view 360° panorama</p>
        </CardContent>
      </Card>
    );
  }
  
  return (
    <div ref={streetViewRef} className="w-full h-full min-h-[400px]" />
  );
};

interface StreetViewProps {
  point: Point | null;
}

const StreetView = ({ point }: StreetViewProps) => {
  if (!point) {
    return (
      <Card className="h-full flex items-center justify-center">
        <CardContent className="py-12 text-center text-gray-500">
          <p>Select a point of interest from the map to view 360° panorama</p>
        </CardContent>
      </Card>
    );
  }
  
  return (
    <Card className="h-full overflow-hidden">
      <CardContent className="p-0 h-full">
        <GoogleMapsKeyGate>
          <StreetViewContent point={point} />
        </GoogleMapsKeyGate>
      </CardContent>
    </Card>
  );
};

export default StreetView;
