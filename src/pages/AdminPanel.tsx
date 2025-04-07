import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { sampleTours, Tour, Point } from '@/services/tourService';
import { MapPin, Plus, Trash, Save } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

const AdminPanel = () => {
  // Get authentication context to check if user is admin
  const { user, isAuthenticated } = useAuth();
  
  // If not authenticated or not an admin, redirect to auth page or home
  // if (!isAuthenticated) {
  //   return <Navigate to="/auth" replace />;
  // }
  
  if (isAuthenticated && user?.role !== "ADMIN") {
    return <Navigate to="/" replace />;
  }

  const [tour, setTour] = useState<Partial<Tour>>({
    id: '',
    name: '',
    description: '',
    category: 'Historical',
    points: []
  });
  
  const [newPoint, setNewPoint] = useState<Partial<Point>>({
    name: '',
    description: '',
    position: { lat: 40.7128, lng: -74.0060 }, // Default to NYC
    facts: ['']
  });
  
  const { toast } = useToast();
  
  const handleTourChange = (field: keyof Tour, value: string) => {
    setTour({ ...tour, [field]: value });
  };
  
  const handlePointChange = (field: keyof Point, value: any) => {
    setNewPoint({ ...newPoint, [field]: value });
  };
  
  const handleFactChange = (index: number, value: string) => {
    const updatedFacts = [...(newPoint.facts || [])];
    updatedFacts[index] = value;
    setNewPoint({ ...newPoint, facts: updatedFacts });
  };
  
  const addFact = () => {
    setNewPoint({ ...newPoint, facts: [...(newPoint.facts || []), ''] });
  };
  
  const removeFact = (index: number) => {
    const updatedFacts = [...(newPoint.facts || [])];
    updatedFacts.splice(index, 1);
    setNewPoint({ ...newPoint, facts: updatedFacts });
  };
  
  const addPoint = () => {
    if (!newPoint.name || !newPoint.description) {
      toast({
        title: "Missing information",
        description: "Please provide a name and description for the point of interest.",
        variant: "destructive"
      });
      return;
    }
    
    const pointId = newPoint.name.toLowerCase().replace(/[^a-z0-9]/g, '-');
    const newPointComplete: Point = {
      id: pointId,
      name: newPoint.name || 'Untitled Point',
      description: newPoint.description || '',
      position: newPoint.position || { lat: 0, lng: 0 },
      facts: (newPoint.facts || []).filter(fact => fact.trim() !== '')
    };
    
    setTour({
      ...tour,
      points: [...(tour.points || []), newPointComplete]
    });
    
    // Reset the form
    setNewPoint({
      name: '',
      description: '',
      position: { lat: 40.7128, lng: -74.0060 },
      facts: ['']
    });
    
    toast({
      title: "Point added",
      description: `${newPointComplete.name} has been added to the tour.`
    });
  };
  
  const removePoint = (index: number) => {
    const updatedPoints = [...(tour.points || [])];
    updatedPoints.splice(index, 1);
    setTour({ ...tour, points: updatedPoints });
    
    toast({
      title: "Point removed",
      description: "The point of interest has been removed from the tour."
    });
  };
  
  const saveTour = () => {
    if (!tour.name || !tour.description || !tour.category) {
      toast({
        title: "Missing information",
        description: "Please provide a name, description, and category for the tour.",
        variant: "destructive"
      });
      return;
    }
    
    if (!tour.points || tour.points.length === 0) {
      toast({
        title: "No points of interest",
        description: "Please add at least one point of interest to the tour.",
        variant: "destructive"
      });
      return;
    }
    
    const tourId = tour.name.toLowerCase().replace(/[^a-z0-9]/g, '-');
    const completeTour: Tour = {
      id: tourId,
      name: tour.name,
      description: tour.description,
      category: tour.category,
      points: tour.points || []
    };
    
    // In a real app, this would be saved to a database via an API call
    console.log('Tour to be saved:', completeTour);
    
    toast({
      title: "Tour created",
      description: `${completeTour.name} has been created successfully.`
    });
    
    // Reset the form
    setTour({
      id: '',
      name: '',
      description: '',
      category: 'Historical',
      points: []
    });
  };
  
  const handleSearch = () => {
    // Not implemented in admin panel
  };
  
  return (
    <Layout onSearch={handleSearch}>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-tour-primary">Admin Panel - Create Tour</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Tour Details */}
          <Card>
            <CardHeader>
              <CardTitle>Tour Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="tour-name">Tour Name</Label>
                <Input
                  id="tour-name"
                  value={tour.name}
                  onChange={(e) => handleTourChange('name', e.target.value)}
                  placeholder="e.g., Historical Downtown Tour"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="tour-description">Description</Label>
                <Textarea
                  id="tour-description"
                  value={tour.description}
                  onChange={(e) => handleTourChange('description', e.target.value)}
                  placeholder="Describe your tour..."
                  className="min-h-[100px]"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="tour-category">Category</Label>
                <Select
                  value={tour.category}
                  onValueChange={(value) => handleTourChange('category', value)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Historical">Historical</SelectItem>
                    <SelectItem value="Recreation">Recreation</SelectItem>
                    <SelectItem value="Arts & Culture">Arts & Culture</SelectItem>
                    <SelectItem value="Educational">Educational</SelectItem>
                    <SelectItem value="Real Estate">Real Estate</SelectItem>
                    <SelectItem value="Tourism">Tourism</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
          
          {/* Add Point of Interest */}
          <Card>
            <CardHeader>
              <CardTitle>Add Point of Interest</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="point-name">Name</Label>
                <Input
                  id="point-name"
                  value={newPoint.name}
                  onChange={(e) => handlePointChange('name', e.target.value)}
                  placeholder="e.g., Historic Courthouse"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="point-description">Description</Label>
                <Textarea
                  id="point-description"
                  value={newPoint.description}
                  onChange={(e) => handlePointChange('description', e.target.value)}
                  placeholder="Describe this point of interest..."
                  className="min-h-[80px]"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="point-lat">Latitude</Label>
                  <Input
                    id="point-lat"
                    type="number"
                    step="0.000001"
                    value={newPoint.position?.lat}
                    onChange={(e) => handlePointChange('position', { 
                      ...(newPoint.position || {}), 
                      lat: parseFloat(e.target.value) 
                    })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="point-lng">Longitude</Label>
                  <Input
                    id="point-lng"
                    type="number"
                    step="0.000001"
                    value={newPoint.position?.lng}
                    onChange={(e) => handlePointChange('position', { 
                      ...(newPoint.position || {}), 
                      lng: parseFloat(e.target.value) 
                    })}
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label>Key Facts or Historical Significance</Label>
                {newPoint.facts && newPoint.facts.map((fact, index) => (
                  <div key={index} className="flex items-center space-x-2">
                    <Input
                      value={fact}
                      onChange={(e) => handleFactChange(index, e.target.value)}
                      placeholder={`Fact ${index + 1}`}
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeFact(index)}
                      type="button"
                    >
                      <Trash className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2"
                  onClick={addFact}
                  type="button"
                >
                  <Plus className="h-4 w-4 mr-1" /> Add Fact
                </Button>
              </div>
              
              <Button
                className="w-full bg-tour-primary hover:bg-tour-secondary"
                onClick={addPoint}
              >
                <MapPin className="h-4 w-4 mr-1" /> Add Point to Tour
              </Button>
            </CardContent>
          </Card>
        </div>
        
        {/* Points List */}
        {tour.points && tour.points.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Tour Points ({tour.points.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {tour.points.map((point, index) => (
                  <div key={point.id} className="flex items-start justify-between bg-muted/20 p-3 rounded-md">
                    <div>
                      <h3 className="font-medium">{index + 1}. {point.name}</h3>
                      <p className="text-sm text-muted-foreground line-clamp-1">{point.description}</p>
                      <p className="text-xs text-muted-foreground">
                        {point.position.lat.toFixed(6)}, {point.position.lng.toFixed(6)}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive"
                      onClick={() => removePoint(index)}
                    >
                      <Trash className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
        
        {/* Save Button */}
        <div className="flex justify-end">
          <Button
            className="bg-tour-primary hover:bg-tour-secondary"
            size="lg"
            onClick={saveTour}
            disabled={!tour.name || !tour.description || !tour.points || tour.points.length === 0}
          >
            <Save className="h-4 w-4 mr-2" /> Save Tour
          </Button>
        </div>
      </div>
    </Layout>
  );
};

export default AdminPanel;
