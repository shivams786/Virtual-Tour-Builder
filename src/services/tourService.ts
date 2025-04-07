
export interface Point {
  id: string;
  name: string;
  position: {
    lat: number;
    lng: number;
  };
  description: string;
  facts: string[];
}

export interface Tour {
  id: string;
  name: string;
  description: string;
  points: Point[];
  category: string;
  thumbnail?: string;
}

// Mock data - in a real app, this would come from an API
export const sampleTours: Tour[] = [
  {
    id: "historical-nyc",
    name: "Historical New York City",
    description: "Explore the rich history of NYC with this curated tour of historical landmarks",
    category: "Historical",
    points: [
      {
        id: "st-pauls-chapel",
        name: "St. Paul's Chapel",
        position: { lat: 40.7113, lng: -74.0092 },
        description: "Built in 1766, St. Paul's Chapel is Manhattan's oldest public building in continuous use and the only surviving church from New York City's colonial era.",
        facts: [
          "George Washington prayed here after his inauguration in 1789",
          "Survived the 9/11 attacks despite being across from the World Trade Center",
          "Served as a place of rest and refuge for recovery workers after the 9/11 attacks"
        ]
      },
      {
        id: "fraunces-tavern",
        name: "Fraunces Tavern",
        position: { lat: 40.7035, lng: -74.0116 },
        description: "Dating back to 1762, Fraunces Tavern is one of the oldest buildings in Manhattan and played a significant role in American Revolutionary history.",
        facts: [
          "Site of George Washington's farewell address to his officers in 1783",
          "Housed early federal government offices in the 1780s",
          "Now contains a museum dedicated to Revolutionary War history"
        ]
      },
      {
        id: "federal-hall",
        name: "Federal Hall National Memorial",
        position: { lat: 40.7072, lng: -74.0099 },
        description: "The site where George Washington was inaugurated as the first President of the United States and where the first Congress met.",
        facts: [
          "The Bill of Rights was drafted here",
          "Original building demolished in 1812; current structure built in 1842",
          "Served as the United States Custom House from 1842 to 1862"
        ]
      },
      {
        id: "trinity-church",
        name: "Trinity Church",
        position: { lat: 40.7081, lng: -74.0119 },
        description: "An iconic parish church in the Episcopal Diocese of New York, Trinity Church has been part of NYC's skyline since 1846.",
        facts: [
          "The burial site of Alexander Hamilton",
          "Third church building on the site, completed in 1846",
          "Was once the tallest building in the United States until 1890"
        ]
      }
    ]
  },
  {
    id: "central-park",
    name: "Central Park Experience",
    description: "Discover the hidden gems and famous landmarks in NYC's most beloved park",
    category: "Recreation",
    points: [
      {
        id: "bethesda-fountain",
        name: "Bethesda Fountain",
        position: { lat: 40.7735, lng: -73.9708 },
        description: "One of the largest fountains in New York, featuring the famous 'Angel of the Waters' statue.",
        facts: [
          "Designed by Emma Stebbins in 1868, the first woman to receive a public art commission in NYC",
          "Featured in countless movies and TV shows including Home Alone 2 and Elf",
          "The angel symbolizes the healing powers of water, commemorating the opening of the Croton Aqueduct"
        ]
      },
      {
        id: "bow-bridge",
        name: "Bow Bridge",
        position: { lat: 40.7746, lng: -73.9739 },
        description: "An elegant cast-iron bridge crossing the Lake in Central Park, offering picturesque views.",
        facts: [
          "Built between 1859-1862 as one of the park's original features",
          "Named for its graceful shape resembling an archer's bow",
          "One of the most photographed and filmed locations in Central Park"
        ]
      },
      {
        id: "strawberry-fields",
        name: "Strawberry Fields",
        position: { lat: 40.7756, lng: -73.9756 },
        description: "A living memorial to John Lennon, located near where he lived and was tragically murdered.",
        facts: [
          "Named after the Beatles' song 'Strawberry Fields Forever'",
          "Features the iconic 'Imagine' mosaic, created by Italian craftsmen",
          "Designated as a Garden of Peace by over 120 countries"
        ]
      },
      {
        id: "belvedere-castle",
        name: "Belvedere Castle",
        position: { lat: 40.7794, lng: -73.9694 },
        description: "A miniature castle offering the highest views in Central Park from its observation deck.",
        facts: [
          "Built in 1869 as a Victorian folly (purely decorative building)",
          "Functions as a weather station for the National Weather Service since 1919",
          "Recently restored in 2019 to enhance its original design elements"
        ]
      }
    ]
  },
  {
    id: "brooklyn-arts",
    name: "Brooklyn Arts & Culture",
    description: "Experience Brooklyn's vibrant arts scene and cultural landmarks",
    category: "Arts & Culture",
    points: [
      {
        id: "brooklyn-museum",
        name: "Brooklyn Museum",
        position: { lat: 40.6712, lng: -73.9636 },
        description: "One of the largest and oldest art museums in the United States, hosting a vast collection of artworks.",
        facts: [
          "Founded in 1895 and designed in the Beaux-Arts style",
          "Houses over 1.5 million works of art",
          "Notable for its extensive Egyptian antiquities collection"
        ]
      },
      {
        id: "bam",
        name: "Brooklyn Academy of Music",
        position: { lat: 40.6867, lng: -73.9776 },
        description: "A multi-arts center known for its cutting-edge performances and progressive programming.",
        facts: [
          "Founded in 1861, making it America's oldest performing arts center",
          "Known for avant-garde theater, dance, music, and film festivals",
          "Consists of multiple venues including the Howard Gilman Opera House and BAM Harvey Theater"
        ]
      },
      {
        id: "dumbo-arts",
        name: "DUMBO Arts District",
        position: { lat: 40.7033, lng: -73.9878 },
        description: "A former industrial area transformed into a vibrant arts district with galleries, studios, and public art installations.",
        facts: [
          "Name stands for Down Under the Manhattan Bridge Overpass",
          "Home to numerous art galleries and creative businesses",
          "Features cobblestone streets and converted warehouse spaces"
        ]
      },
      {
        id: "pioneer-works",
        name: "Pioneer Works",
        position: { lat: 40.6798, lng: -74.0121 },
        description: "A cultural center dedicated to experimentation, education, and production across disciplines.",
        facts: [
          "Founded by artist Dustin Yellin in 2012",
          "Housed in a 19th-century iron works factory in Red Hook",
          "Operates residency programs for artists, scientists, and technologists"
        ]
      }
    ]
  }
];

// Simulate API calls
export const fetchTours = (): Promise<Tour[]> => {
  return new Promise((resolve) => {
    // Simulate network delay
    setTimeout(() => resolve(sampleTours), 500);
  });
};

export const fetchTourById = (id: string): Promise<Tour | null> => {
  return new Promise((resolve) => {
    const tour = sampleTours.find(tour => tour.id === id) || null;
    setTimeout(() => resolve(tour), 300);
  });
};

export const searchTours = (query: string): Promise<Tour[]> => {
  return new Promise((resolve) => {
    const normalizedQuery = query.toLowerCase().trim();
    const results = sampleTours.filter(tour => 
      tour.name.toLowerCase().includes(normalizedQuery) ||
      tour.description.toLowerCase().includes(normalizedQuery) ||
      tour.points.some(point => 
        point.name.toLowerCase().includes(normalizedQuery) ||
        point.description.toLowerCase().includes(normalizedQuery)
      )
    );
    setTimeout(() => resolve(results), 400);
  });
};
