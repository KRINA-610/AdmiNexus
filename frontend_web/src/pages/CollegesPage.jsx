import { useState, useEffect } from 'react';
import { FiFilter, FiMapPin, FiBookOpen } from 'react-icons/fi';
import apiService from '../services/api';
import CollegeGrid from '../components/CollegeGrid';
import SearchBar from '../components/ui/SearchBar';
import Pagination from '../components/ui/Pagination';

const CollegesPage = () => {
  const [colleges, setColleges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [totalColleges, setTotalColleges] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);
  
  // Filters
  const [filters, setFilters] = useState({
    state: '',
    city: '',
    affiliation: '',
    ranking: '',
  });
  
  // Filter options
  const [filterOptions, setFilterOptions] = useState({
    states: [],
    cities: [],
    affiliations: [],
    rankings: ['1-100', '101-200', '201-500', '500+'],
  });
  
  const itemsPerPage = 12;
  
  useEffect(() => {
    // Fetch filter options
    const fetchFilterOptions = async () => {
      try {
        // Get filter options from the API
        const response = await apiService.colleges.getFilters();
        
        if (response.data) {
          setFilterOptions({
            states: response.data.locations || [],
            cities: response.data.locations || [], // For simplicity, reusing locations
            affiliations: response.data.categories || [],
            rankings: response.data.ratings?.map(r => r.label) || ['1-100', '101-200', '201-500', '500+'],
          });
        }
      } catch (error) {
        console.error('Error fetching filter options:', error);
        // Fallback to mock data
        setFilterOptions({
          states: ['Delhi', 'Maharashtra', 'Tamil Nadu', 'Karnataka', 'Telangana'],
          cities: ['New Delhi', 'Mumbai', 'Chennai', 'Bangalore', 'Hyderabad'],
          affiliations: ['Central University', 'State University', 'Deemed University', 'Private University', 'Autonomous'],
          rankings: ['1-100', '101-200', '201-500', '500+'],
        });
      }
    };
    
    fetchFilterOptions();
    fetchColleges();
  }, [currentPage, filters, searchQuery]);
  
  const fetchColleges = async () => {
    setLoading(true);
    
    try {
      let response;
      const params = {
        page: currentPage,
        limit: itemsPerPage,
        location: filters.state || filters.city, // Send either state or city as location
        category: filters.affiliation,
        rating: filters.ranking ? filters.ranking.split('★')[0] : null, // Extract number from "3★ & above"
      };
      
      if (searchQuery) {
        // Use search endpoint if there's a query
        response = await apiService.colleges.search(searchQuery, params);
      } else {
        // Otherwise get all colleges with filters
        response = await apiService.colleges.getAll(params);
      }
      
      // Update state with response data
      if (response.data) {
        setColleges(response.data.colleges || []);
        setTotalColleges(response.data.total || 0);
        setTotalPages(response.data.total_pages || 1);
      }
    } catch (error) {
      console.error('Error fetching colleges:', error);
      setColleges([]);
      setTotalColleges(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  };
  
  const handleSearch = () => {
    setCurrentPage(1); // Reset to first page
    fetchColleges();
  };
  
  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
    setCurrentPage(1); // Reset to first page when filters change
  };
  
  const clearFilters = () => {
    setFilters({
      state: '',
      city: '',
      affiliation: '',
      ranking: '',
    });
    setCurrentPage(1);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Colleges</h1>
        <p className="text-gray-600">
          Discover and explore colleges across India to find the perfect match for your academic goals.
        </p>
      </div>
      
      {/* Search and filter section */}
      <div className="mb-8">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="lg:flex-1">
            <SearchBar 
              value={searchQuery}
              onChange={setSearchQuery}
              onSearch={handleSearch}
              placeholder="Search colleges by name, location, etc."
            />
          </div>
          
          <button
            onClick={() => setFiltersOpen(!filtersOpen)}
            className="flex items-center justify-center px-4 py-2 border border-gray-300 rounded-md bg-white text-gray-700 hover:bg-gray-50"
          >
            <FiFilter className="mr-2" />
            Filters
          </button>
        </div>
        
        {filtersOpen && (
          <div className="mt-4 p-4 bg-white shadow rounded-lg">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* State filter */}
              <div>
                <label htmlFor="state-filter" className="block text-sm font-medium text-gray-700 mb-1">
                  <FiMapPin className="inline mr-1" /> State
                </label>
                <select
                  id="state-filter"
                  value={filters.state}
                  onChange={(e) => handleFilterChange('state', e.target.value)}
                  className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                >
                  <option value="">All States</option>
                  {filterOptions.states.map((state) => (
                    <option key={state} value={state}>{state}</option>
                  ))}
                </select>
              </div>
              
              {/* City filter */}
              <div>
                <label htmlFor="city-filter" className="block text-sm font-medium text-gray-700 mb-1">
                  <FiMapPin className="inline mr-1" /> City
                </label>
                <select
                  id="city-filter"
                  value={filters.city}
                  onChange={(e) => handleFilterChange('city', e.target.value)}
                  className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                >
                  <option value="">All Cities</option>
                  {filterOptions.cities.map((city) => (
                    <option key={city} value={city}>{city}</option>
                  ))}
                </select>
              </div>
              
              {/* Affiliation filter */}
              <div>
                <label htmlFor="affiliation-filter" className="block text-sm font-medium text-gray-700 mb-1">
                  <FiBookOpen className="inline mr-1" /> Affiliation
                </label>
                <select
                  id="affiliation-filter"
                  value={filters.affiliation}
                  onChange={(e) => handleFilterChange('affiliation', e.target.value)}
                  className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                >
                  <option value="">All Affiliations</option>
                  {filterOptions.affiliations.map((affiliation) => (
                    <option key={affiliation} value={affiliation}>{affiliation}</option>
                  ))}
                </select>
              </div>
              
              {/* Ranking filter */}
              <div>
                <label htmlFor="ranking-filter" className="block text-sm font-medium text-gray-700 mb-1">
                  Ranking
                </label>
                <select
                  id="ranking-filter"
                  value={filters.ranking}
                  onChange={(e) => handleFilterChange('ranking', e.target.value)}
                  className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                >
                  <option value="">All Rankings</option>
                  {filterOptions.rankings.map((ranking) => (
                    <option key={ranking} value={ranking}>{ranking}</option>
                  ))}
                </select>
              </div>
            </div>
            
            <div className="mt-4 flex justify-end">
              <button
                onClick={clearFilters}
                className="px-4 py-2 text-sm text-gray-700 hover:text-gray-900"
              >
                Clear Filters
              </button>
            </div>
          </div>
        )}
      </div>
      
      {/* Results count */}
      <div className="mb-4 flex justify-between items-center">
        <p className="text-gray-600">
          {loading 
            ? 'Loading colleges...' 
            : `Showing ${colleges.length} of ${totalColleges} colleges`}
        </p>
      </div>
      
      {/* Colleges grid */}
      <CollegeGrid 
        colleges={colleges} 
        loading={loading} 
        emptyMessage="No colleges found matching your criteria. Try adjusting your filters."
      />
      
      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-8">
          <Pagination 
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            disabled={loading}
          />
        </div>
      )}
    </div>
  );
};

export default CollegesPage; 