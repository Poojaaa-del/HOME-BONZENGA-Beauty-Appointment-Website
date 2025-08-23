import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const SearchPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedLocation, setSelectedLocation] = useState('');

  // Mock data for demonstration
  const mockVendors = [
    {
      id: 1,
      name: 'Beauty Haven',
      category: 'salon',
      location: 'Downtown',
      rating: 4.8,
      reviewCount: 127,
      services: ['Haircut', 'Manicure', 'Facial'],
      image: 'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=150&h=150&fit=crop&crop=center',
      fallbackIcon: '💇‍♀️'
    },
    {
      id: 2,
      name: 'Nail Art Studio',
      category: 'nail',
      location: 'Westside',
      rating: 4.6,
      reviewCount: 89,
      services: ['Manicure', 'Pedicure', 'Nail Art'],
      image: 'https://images.unsplash.com/photo-1604654894610-df63bc536371?w=150&h=150&fit=crop&crop=center',
      fallbackIcon: '💅'
    },
    {
      id: 3,
      name: 'Glamour Makeup',
      category: 'makeup',
      location: 'Eastside',
      rating: 4.9,
      reviewCount: 156,
      services: ['Makeup', 'Hair Styling', 'Bridal'],
      image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=150&h=150&fit=crop&crop=center',
      fallbackIcon: '✨'
    }
  ];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: Implement search logic
    console.log('Search submitted:', { searchQuery, selectedCategory, selectedLocation });
  };

  const handleVendorClick = (vendorId: number) => {
    navigate(`/customer/book/${vendorId}`);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        {/* Search Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Find Beauty Services</h1>
          <p className="text-muted-foreground">
            Discover and book appointments with top-rated beauty professionals
          </p>
        </div>

        {/* Search Form */}
        <div className="bg-card p-6 rounded-lg border mb-8">
          <form onSubmit={handleSearch} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Search Input */}
              <div>
                <label htmlFor="search" className="block text-sm font-medium mb-2">
                  Search Services
                </label>
                <input
                  type="text"
                  id="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="e.g., manicure, haircut, facial..."
                  className="w-full p-3 border border-input rounded-md bg-background"
                />
              </div>

              {/* Category Filter */}
              <div>
                <label htmlFor="category" className="block text-sm font-medium mb-2">
                  Category
                </label>
                <select
                  id="category"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full p-3 border border-input rounded-md bg-background"
                >
                  <option value="all">All Categories</option>
                  <option value="salon">Salon</option>
                  <option value="nail">Nail Services</option>
                  <option value="makeup">Makeup</option>
                  <option value="spa">Spa & Wellness</option>
                  <option value="barber">Barber Shop</option>
                </select>
              </div>

              {/* Location Filter */}
              <div>
                <label htmlFor="location" className="block text-sm font-medium mb-2">
                  Location
                </label>
                <select
                  id="location"
                  value={selectedLocation}
                  onChange={(e) => setSelectedLocation(e.target.value)}
                  className="w-full p-3 border border-input rounded-md bg-background"
                >
                  <option value="">All Locations</option>
                  <option value="downtown">Downtown</option>
                  <option value="westside">Westside</option>
                  <option value="eastside">Eastside</option>
                  <option value="northside">Northside</option>
                  <option value="southside">Southside</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="w-full md:w-auto bg-primary text-primary-foreground px-6 py-3 rounded-md hover:bg-primary/90 transition-colors font-medium"
            >
              Search Services
            </button>
          </form>
        </div>

        {/* Search Results */}
        <div>
          <h2 className="text-2xl font-bold mb-6">Available Vendors</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {mockVendors.map((vendor) => (
              <div
                key={vendor.id}
                className="bg-card p-6 rounded-lg border hover:shadow-lg transition-shadow cursor-pointer"
                onClick={() => handleVendorClick(vendor.id)}
              >
                <div className="flex items-center mb-4">
                  <div className="w-16 h-16 rounded-full mr-4 flex items-center justify-center bg-primary/10 text-2xl">
                    {vendor.fallbackIcon}
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg">{vendor.name}</h3>
                    <p className="text-sm text-muted-foreground capitalize">{vendor.category}</p>
                  </div>
                </div>

                <div className="mb-4">
                  <div className="flex items-center mb-2">
                    <span className="text-yellow-500 mr-1">★</span>
                    <span className="font-semibold">{vendor.rating}</span>
                    <span className="text-muted-foreground text-sm ml-1">
                      ({vendor.reviewCount} reviews)
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">{vendor.location}</p>
                </div>

                <div className="mb-4">
                  <h4 className="font-medium mb-2">Services:</h4>
                  <div className="flex flex-wrap gap-2">
                    {vendor.services.map((service, index) => (
                      <span
                        key={index}
                        className="bg-secondary text-secondary-foreground px-2 py-1 rounded-md text-xs"
                      >
                        {service}
                      </span>
                    ))}
                  </div>
                </div>

                <button className="w-full bg-primary text-primary-foreground py-2 px-4 rounded-md hover:bg-primary/90 transition-colors">
                  Book Appointment
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SearchPage;
