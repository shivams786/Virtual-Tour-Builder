
import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';

interface GoogleMapsApiKeyInputProps {
  onApiKeySubmit: (apiKey: string) => void;
}

const GoogleMapsApiKeyInput = ({ onApiKeySubmit }: GoogleMapsApiKeyInputProps) => {
  const [apiKey, setApiKey] = useState('');
  const { toast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey.trim()) {
      toast({
        title: 'API Key Required',
        description: 'Please enter a Google Maps API key to use the map features.',
        variant: 'destructive',
      });
      return;
    }
    
    localStorage.setItem('google_maps_api_key', apiKey);
    onApiKeySubmit(apiKey);
    
    toast({
      title: 'Success!',
      description: 'Google Maps API key has been saved.',
    });
  };

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle>Google Maps API Key Required</CardTitle>
        <CardDescription>
          Enter your Google Maps API key to enable map and street view features.
          Get a key from the <a href="https://developers.google.com/maps/documentation/javascript/get-api-key" target="_blank" rel="noopener noreferrer" className="text-primary underline">Google Cloud Console</a>.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col md:flex-row gap-4">
          <Input
            type="text"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="Enter Google Maps API Key"
            className="flex-1"
            required
          />
          <Button type="submit">Save API Key</Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default GoogleMapsApiKeyInput;
