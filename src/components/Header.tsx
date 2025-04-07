import React, { useState, useEffect, useRef } from 'react';
import { Search, Map, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import UserMenu from '@/components/UserMenu';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

interface HeaderProps {
  onSearch: (query: string) => void;
  onLocationSelect?: (location: { name: string; position: { lat: number; lng: number } }) => void;
}

interface Suggestion {
  name: string;
  position: {
    lat: number;
    lng: number;
  };
}

const Header = ({ onSearch, onLocationSelect }: HeaderProps) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const searchTimeout = useRef<number | null>(null);
  const autocompleteService = useRef<google.maps.places.AutocompleteService | null>(null);
  const placesService = useRef<google.maps.places.PlacesService | null>(null);
  const dummyElement = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.google && window.google.maps && window.google.maps.places) {
      autocompleteService.current = new google.maps.places.AutocompleteService();
      if (dummyElement.current) {
        placesService.current = new google.maps.places.PlacesService(dummyElement.current);
      }
    }
  }, []);

  const fetchSuggestions = (query: string) => {
    if (!query || !autocompleteService.current) return;

    setIsSearching(true);
    autocompleteService.current.getPlacePredictions(
      { input: query },
      (predictions, status) => {
        if (status === google.maps.places.PlacesServiceStatus.OK && predictions) {
          // Process only the first 5 predictions
          const limitedPredictions = predictions.slice(0, 5);
          
          // For each prediction, get place details to get coordinates
          const processedSuggestions: Suggestion[] = [];
          let processed = 0;
          
          limitedPredictions.forEach((prediction) => {
            if (placesService.current) {
              placesService.current.getDetails(
                { placeId: prediction.place_id },
                (place, detailStatus) => {
                  processed++;
                  
                  if (detailStatus === google.maps.places.PlacesServiceStatus.OK && place && place.geometry && place.geometry.location) {
                    processedSuggestions.push({
                      name: prediction.description,
                      position: {
                        lat: place.geometry.location.lat(),
                        lng: place.geometry.location.lng()
                      }
                    });
                  }
                  
                  // When all places are processed, update suggestions
                  if (processed === limitedPredictions.length) {
                    setSuggestions(processedSuggestions);
                    setIsSearching(false);
                    setOpen(true);
                  }
                }
              );
            }
          });
        } else {
          setSuggestions([]);
          setIsSearching(false);
        }
      }
    );
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
    
    // Debounce the API calls
    if (searchTimeout.current) {
      window.clearTimeout(searchTimeout.current);
    }
    
    if (value.length > 2) {
      searchTimeout.current = window.setTimeout(() => {
        fetchSuggestions(value);
      }, 300);
    } else {
      setSuggestions([]);
      setOpen(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(searchQuery);
    setOpen(false);
  };

  const handleSuggestionSelect = (suggestion: Suggestion) => {
    setSearchQuery(suggestion.name);
    setOpen(false);
    
    if (onLocationSelect) {
      onLocationSelect(suggestion);
    }
    
    onSearch(suggestion.name);
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    setSuggestions([]);
    setOpen(false);
  };

  return (
    <header className="bg-gradient-to-r from-tour-primary via-tour-secondary to-tour-tertiary text-white py-4 px-6 shadow-lg sticky top-0 z-50">
      <div ref={dummyElement} style={{ display: 'none' }}></div>
      <div className="container mx-auto flex flex-col md:flex-row justify-between items-center">
        <Link to="/" className="flex items-center mb-4 md:mb-0 group">
          <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center mr-3 shadow-md transition-transform duration-300 group-hover:scale-110">
            <Map className="h-6 w-6 text-tour-primary" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Virtual Tour <span className="font-light">Builder</span>
          </h1>
        </Link>
        
        <div className="flex w-full md:w-auto items-center gap-4">
          {/* <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <div className="w-full md:w-80 relative">
                <form onSubmit={handleSubmit}>
                  <div className="relative">
                    <Input
                      type="text"
                      placeholder="Search for locations or tours..."
                      className="pl-10 pr-8 py-2 w-full bg-white/10 border-white/20 focus:border-white text-white placeholder:text-white/70 rounded-md backdrop-blur-sm shadow-inner"
                      value={searchQuery}
                      onChange={handleInputChange}
                    />
                    <Button 
                      type="submit" 
                      size="icon" 
                      variant="ghost" 
                      className="absolute left-2 top-1/2 transform -translate-y-1/2 text-white/70 hover:text-white"
                    >
                    <Search className="h-5 w-5" />
                    </Button>
                    {searchQuery && (
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={handleClearSearch}
                        className="absolute right-2 top-1/2 transform -translate-y-1/2 text-white/70 hover:text-white"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </form>
              </div>
            </PopoverTrigger>
            <PopoverContent className="w-full p-0 md:w-80" align="start">
              <Command>
                <CommandList>
                  {isSearching ? (
                    <CommandEmpty>Loading suggestions...</CommandEmpty>
                  ) : suggestions.length === 0 ? (
                    <CommandEmpty>No locations found.</CommandEmpty>
                  ) : (
                    <CommandGroup heading="Suggestions">
                      {suggestions.map((suggestion, index) => (
                        <CommandItem
                          key={index}
                          onSelect={() => handleSuggestionSelect(suggestion)}
                          className="cursor-pointer"
                        >
                          <Search className="mr-2 h-4 w-4 text-muted-foreground" />
                          <span>{suggestion.name}</span>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  )}
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover> */}
          
          <UserMenu />
        </div>
      </div>
    </header>
  );
};

export default Header;
