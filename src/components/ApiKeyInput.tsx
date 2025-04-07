
import React, { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';

interface ApiKeyInputProps {
  onApiKeySubmit: (apiKey: string) => void;
}

const API_KEY_STORAGE_KEY = 'vt-maps-api-key';

const ApiKeyInput = ({ onApiKeySubmit }: ApiKeyInputProps) => {
  const [apiKey, setApiKey] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    // Check if we have a saved API key
    const savedApiKey = localStorage.getItem(API_KEY_STORAGE_KEY);
    if (savedApiKey) {
      setApiKey(savedApiKey);
      onApiKeySubmit(savedApiKey);
    }
  }, [onApiKeySubmit]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey.trim()) {
      toast({
        title: 'API Key Required',
        description: 'Please enter a Google Maps API key.',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    
    // In a real app, we would validate the API key with a test request
    setTimeout(() => {
      localStorage.setItem(API_KEY_STORAGE_KEY, apiKey);
      onApiKeySubmit(apiKey);
      
      toast({
        title: 'API Key Saved',
        description: 'Your Google Maps API key has been saved.',
      });
      
      setIsSubmitting(false);
    }, 1000);
  };

  return (
    <Card className="max-w-md mx-auto">
      <CardHeader>
        <CardTitle>Google Maps API Key</CardTitle>
        <CardDescription>
          You need to provide a Google Maps API key with Street View and Maps JavaScript API enabled.
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent>
          <div className="space-y-4">
            <div className="space-y-2">
              <Input
                id="api-key"
                type="text"
                placeholder="Enter your Google Maps API key"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
              />
            </div>
            <p className="text-xs text-gray-500">
              Your API key will be stored locally on your device. Visit the{' '}
              <a 
                href="https://console.cloud.google.com/google/maps-apis/overview" 
                target="_blank" 
                rel="noreferrer"
                className="text-tour-primary hover:underline"
              >
                Google Cloud Console
              </a>{' '}
              to obtain an API key.
            </p>
          </div>
        </CardContent>
        <CardFooter>
          <Button 
            type="submit" 
            className="w-full bg-tour-primary hover:bg-tour-secondary"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Saving...' : 'Save API Key'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
};

export default ApiKeyInput;
