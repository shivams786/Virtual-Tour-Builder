import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '@/components/Layout';
import { useToast } from '@/hooks/use-toast';
import TourSelector from '@/components/TourSelector';
import TourMap from '@/components/TourMap';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';
import { fetchTours, searchTours, Tour, Point } from '@/services/tourService';

interface CustomLocation {
  name: string;
  position: {
    lat: number;
    lng: number;
  };
}

const Index = () => {
  const [tours, setTours] = useState<Tour[]>([]);
  const [filteredTours, setFilteredTours] = useState<Tour[]>([]);
  const [selectedTour, setSelectedTour] = useState<Tour | null>(null);
  const [selectedPoint, setSelectedPoint] = useState<Point | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedLocation, setSelectedLocation] = useState<CustomLocation | null>(null);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const loadTours = async () => {
      try {
        const data = await fetchTours();
        setTours(data);
        setFilteredTours(data);
        setLoading(false);
      } catch (error) {
        console.error('Failed to load tours:', error);
        toast({
          title: 'Error',
          description: 'Failed to load tours. Please try again later.',
          variant: 'destructive',
        });
        setLoading(false);
      }
    };

    loadTours();
  }, [toast]);

  const handleSearch = async (query: string) => {
    if (!query.trim()) {
      setFilteredTours(tours);
      return;
    }

    try {
      const results = await searchTours(query);
      setFilteredTours(results);
      
      if (results.length === 0) {
        toast({
          title: 'No results found',
          description: `No tours found matching "${query}"`,
        });
      } else {
        toast({
          title: 'Search results',
          description: `Found ${results.length} tour${results.length !== 1 ? 's' : ''} matching "${query}"`,
        });
      }
    } catch (error) {
      console.error('Search failed:', error);
      toast({
        title: 'Search failed',
        description: 'An error occurred while searching. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const handleSelectTour = (tour: Tour) => {
    setSelectedTour(tour);
    setSelectedPoint(null);
    // Clear selected location when a tour is selected
    setSelectedLocation(null);
  };

  const handlePointSelect = (point: Point) => {
    setSelectedPoint(point);
  };

  const handleLocationSelect = (location: CustomLocation) => {
    setSelectedLocation(location);
    // Clear selected tour and point when a location is selected
    setSelectedTour(null);
    setSelectedPoint(null);
  };

  const handleViewTour = () => {
    if (selectedTour) {
      navigate(`/tour/${selectedTour.id}`);
    }
  };

  return (
    <Layout 
      onSearch={handleSearch} 
      onLocationSelect={handleLocationSelect}
    >
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row gap-6">
          <div className="w-full md:w-1/3 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-xl text-tour-primary">
                  Virtual Tour Builder
                  <Badge variant="secondary" className="ml-2 bg-tour-secondary text-white">Beta</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  Explore locations through immersive virtual tours with interactive maps and 360-degree Street View panoramas.
                </p>
                <div className="flex flex-wrap gap-2 mb-4">
                  <Badge variant="outline" className="bg-tour-light/10">Historical Sites</Badge>
                  <Badge variant="outline" className="bg-tour-light/10">Real Estate</Badge>
                  <Badge variant="outline" className="bg-tour-light/10">Campus Tours</Badge>
                  <Badge variant="outline" className="bg-tour-light/10">Tourism</Badge>
                </div>
              </CardContent>
            </Card>
            
            <TourSelector
              tours={filteredTours}
              selectedTour={selectedTour}
              onSelectTour={handleSelectTour}
            />
            
            {selectedTour && (
              <Card className="animate-fade-in">
                <CardHeader>
                  <CardTitle className="text-lg">{selectedTour.name}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm">{selectedTour.description}</p>
                  <p className="text-sm">This tour contains {selectedTour.points.length} points of interest.</p>
                  <Button 
                    className="w-full bg-tour-primary hover:bg-tour-secondary"
                    onClick={handleViewTour}
                  >
                    Start Tour <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            )}

            {selectedLocation && (
              <Card className="animate-fade-in">
                <CardHeader>
                  <CardTitle className="text-lg">Selected Location</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm">{selectedLocation.name}</p>
                </CardContent>
              </Card>
            )}
          </div>
          
          <div className="w-full md:w-2/3">
            <div className="h-[600px]">
              <TourMap
                selectedTour={selectedTour}
                selectedPoint={selectedPoint}
                onPointSelect={handlePointSelect}
                customLocation={selectedLocation}
              />
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default Index;
