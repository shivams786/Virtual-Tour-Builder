
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { MapPin } from 'lucide-react';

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
  description: string;
  points: Point[];
  category: string;
  thumbnail?: string;
}

interface TourSelectorProps {
  tours: Tour[];
  selectedTour: Tour | null;
  onSelectTour: (tour: Tour) => void;
}

const TourSelector = ({ tours, selectedTour, onSelectTour }: TourSelectorProps) => {
  return (
    <Card className="mb-4">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg text-tour-tertiary">Available Tours</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="h-[200px] px-4 pb-4">
          <div className="grid grid-cols-1 gap-3">
            {tours.map((tour) => (
              <Button
                key={tour.id}
                variant={selectedTour?.id === tour.id ? "default" : "outline"}
                className={`h-auto py-3 px-4 justify-start flex-col items-start text-left w-full ${
                  selectedTour?.id === tour.id ? "bg-tour-primary text-white" : ""
                }`}
                onClick={() => onSelectTour(tour)}
              >
                <div className="flex items-center w-full">
                  <MapPin className="mr-2 h-4 w-4" />
                  <span className="font-medium">{tour.name}</span>
                </div>
                <div className="mt-1 text-xs opacity-80 w-full truncate">
                  {tour.description}
                </div>
                <div className="mt-2 flex justify-between w-full items-center">
                  <span className="text-xs bg-tour-dark/20 dark:bg-white/20 px-2 py-1 rounded-full">
                    {tour.category}
                  </span>
                  <span className="text-xs">{tour.points.length} points</span>
                </div>
              </Button>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
};

export default TourSelector;
