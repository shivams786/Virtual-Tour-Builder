
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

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

interface PointDetailsProps {
  point: Point | null;
}

const PointDetails = ({ point }: PointDetailsProps) => {
  if (!point) {
    return null;
  }

  return (
    <Card className="mt-4 animate-fade-in">
      <CardHeader className="pb-2">
        <CardTitle className="text-xl font-bold flex items-center">
          {point.name}
          <Badge variant="secondary" className="ml-2 bg-tour-secondary text-white">Point of Interest</Badge>
        </CardTitle>
        <CardDescription className="text-sm text-gray-500">
          {point.position.lat.toFixed(6)}, {point.position.lng.toFixed(6)}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="text-sm space-y-4">
          <p>{point.description}</p>
          
          {point.facts && point.facts.length > 0 && (
            <>
              <h4 className="font-semibold text-tour-secondary mt-2">Key Facts</h4>
              <ul className="list-disc pl-4 space-y-1">
                {point.facts.map((fact, index) => (
                  <li key={index}>{fact}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default PointDetails;
