
import React from 'react';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';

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

interface TourNavigationProps {
  points: Point[];
  currentPointIndex: number;
  onNavigate: (index: number) => void;
}

const TourNavigation = ({ points, currentPointIndex, onNavigate }: TourNavigationProps) => {
  const hasPrevious = currentPointIndex > 0;
  const hasNext = currentPointIndex < points.length - 1;

  return (
    <div className="flex items-center justify-between px-2 py-3">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => hasPrevious && onNavigate(currentPointIndex - 1)}
        disabled={!hasPrevious}
        className={!hasPrevious ? 'opacity-50 cursor-not-allowed' : ''}
      >
        <ChevronLeft className="h-4 w-4 mr-1" />
        Previous
      </Button>

      <div className="text-sm font-medium">
        {currentPointIndex + 1} of {points.length}
      </div>

      <Button
        variant="ghost"
        size="sm"
        onClick={() => hasNext && onNavigate(currentPointIndex + 1)}
        disabled={!hasNext}
        className={!hasNext ? 'opacity-50 cursor-not-allowed' : ''}
      >
        Next
        <ChevronRight className="h-4 w-4 ml-1" />
      </Button>
    </div>
  );
};

export default TourNavigation;
