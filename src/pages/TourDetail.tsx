
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '@/components/Layout';
import TourMap from '@/components/TourMap';
import StreetView from '@/components/StreetView';
import PointDetails from '@/components/PointDetails';
import TourNavigation from '@/components/TourNavigation';
import { fetchTourById, Tour, Point, searchTours } from '@/services/tourService';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

const TourDetail = () => {
  const { id } = useParams<{ id: string }>();
  const [tour, setTour] = useState<Tour | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPoint, setSelectedPoint] = useState<Point | null>(null);
  const [currentPointIndex, setCurrentPointIndex] = useState(0);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const loadTour = async () => {
      if (!id) return;
      
      try {
        setLoading(true);
        const tourData = await fetchTourById(id);
        
        if (!tourData) {
          toast({
            title: 'Tour not found',
            description: 'The requested tour could not be found.',
            variant: 'destructive',
          });
          navigate('/');
          return;
        }
        
        setTour(tourData);
        
        // Select the first point by default
        if (tourData.points.length > 0) {
          setSelectedPoint(tourData.points[0]);
          setCurrentPointIndex(0);
        }
      } catch (error) {
        console.error('Failed to load tour:', error);
        toast({
          title: 'Error',
          description: 'Failed to load tour details. Please try again later.',
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    };
    
    loadTour();
  }, [id, toast, navigate]);

  const handlePointSelect = (point: Point) => {
    setSelectedPoint(point);
    const index = tour?.points.findIndex(p => p.id === point.id) ?? 0;
    setCurrentPointIndex(index >= 0 ? index : 0);
  };

  const handleNavigate = (index: number) => {
    if (!tour) return;
    if (index >= 0 && index < tour.points.length) {
      setSelectedPoint(tour.points[index]);
      setCurrentPointIndex(index);
    }
  };

  const handleSearch = async (query: string) => {
    if (!query.trim()) return;
    
    try {
      const results = await searchTours(query);
      
      if (results.length === 0) {
        toast({
          title: 'No results found',
          description: `No tours found matching "${query}"`,
        });
      } else {
        toast({
          title: 'Search results',
          description: `Found ${results.length} tour${results.length !== 1 ? 's' : ''}`,
        });
        navigate('/');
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

  if (loading) {
    return (
      <Layout onSearch={handleSearch}>
        <div className="flex justify-center items-center h-[600px]">
          <div className="animate-pulse space-y-4 w-full">
            <div className="h-8 bg-slate-200 rounded w-1/4 mx-auto"></div>
            <div className="h-80 bg-slate-200 rounded"></div>
            <div className="h-40 bg-slate-200 rounded"></div>
          </div>
        </div>
      </Layout>
    );
  }

  if (!tour) return null;

  return (
    <Layout onSearch={handleSearch}>
      <div className="mb-4 flex justify-between items-center">
        <Button variant="outline" className="flex items-center" onClick={() => navigate('/')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to All Tours
        </Button>
        <h1 className="text-2xl font-bold text-tour-primary">{tour.name}</h1>
        <div className="w-24"></div> {/* Spacer to center the title */}
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="h-[400px]">
            <TourMap
              selectedTour={tour}
              selectedPoint={selectedPoint}
              onPointSelect={handlePointSelect}
            />
          </div>
          
          {tour.points.length > 0 && (
            <TourNavigation
              points={tour.points}
              currentPointIndex={currentPointIndex}
              onNavigate={handleNavigate}
            />
          )}
        </div>
        
        <div className="space-y-4">
          <div className="h-[400px]">
            <StreetView point={selectedPoint} />
          </div>
          
          <PointDetails point={selectedPoint} />
        </div>
      </div>
    </Layout>
  );
};

export default TourDetail;
