import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FiSearch, FiX, FiPlus, FiExternalLink, FiMapPin, FiCheckCircle, FiXCircle } from 'react-icons/fi';
import apiService from '../services/api';
import CompareColleges from '../components/ui/CompareColleges';

const CompareCollegesPage = () => {
  const [colleges, setColleges] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedColleges, setSelectedColleges] = useState([]);
  const [loading, setLoading] = useState(false);
  const location = useLocation();
  
  // Parse college IDs from URL query params
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const collegeIds = searchParams.getAll('ids');
    
    if (collegeIds.length > 0) {
      fetchCollegesByIds(collegeIds);
    }
  }, [location.search]);
  
  // Fetch colleges based on IDs from URL
  const fetchCollegesByIds = async (ids) => {
    if (!ids || ids.length === 0) return;
    
    try {
      setLoading(true);
      const promises = ids.map(id => apiService.colleges.getById(id));
      const responses = await Promise.all(promises);
      
      const collegesData = responses.map(response => response.data);
      setSelectedColleges(collegesData);
    } catch (error) {
      console.error('Error fetching colleges by IDs:', error);
    } finally {
      setLoading(false);
    }
  };
  
  // Fetch initial list of colleges
  useEffect(() => {
    const fetchColleges = async () => {
      try {
        setLoading(true);
        const response = await apiService.colleges.getAll({ limit: 50 });
        setColleges(response.data || []);
      } catch (error) {
        console.error('Error fetching colleges:', error);
        setColleges(mockColleges);
      } finally {
        setLoading(false);
      }
    };
    
    fetchColleges();
  }, []);
  
  // Search for colleges
  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    
    try {
      setIsSearching(true);
      const response = await apiService.colleges.search(searchQuery, { limit: 10 });
      setSearchResults(response.data || []);
    } catch (error) {
      console.error('Error searching colleges:', error);
      // Filter mock colleges if API fails
      const filtered = colleges.filter(college => 
        college.institute_name.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setSearchResults(filtered);
    } finally {
      setIsSearching(false);
    }
  };
  
  // Add college to comparison
  const addCollege = (college) => {
    // Check if college is already selected
    if (selectedColleges.some(c => c._id === college._id)) {
      return;
    }
    
    // Limit to maximum 4 colleges for comparison
    if (selectedColleges.length >= 4) {
      alert('You can compare up to 4 colleges at a time');
      return;
    }
    
    setSelectedColleges([...selectedColleges, college]);
    setSearchQuery('');
    setSearchResults([]);
    
    // Update URL with selected college IDs
    updateURLWithCollegeIds([...selectedColleges, college].map(c => c._id));
  };
  
  // Remove college from comparison
  const removeCollege = (collegeId) => {
    const updatedColleges = selectedColleges.filter(college => college._id !== collegeId);
    setSelectedColleges(updatedColleges);
    
    // Update URL with remaining college IDs
    updateURLWithCollegeIds(updatedColleges.map(c => c._id));
  };
  
  // Update URL with selected college IDs
  const updateURLWithCollegeIds = (ids) => {
    const searchParams = new URLSearchParams();
    
    ids.forEach(id => {
      searchParams.append('ids', id);
    });
    
    const newUrl = `${window.location.pathname}?${searchParams.toString()}`;
    window.history.pushState({ path: newUrl }, '', newUrl);
  };
  
  // Mock colleges data for fallback
  const mockColleges = [
    {
      _id: '1',
      institute_name: 'Stanford University',
      location: 'Stanford, California',
      state: 'California',
      affiliation: 'Private Research University',
      description: 'Stanford University is a private research university in Stanford, California.',
      website: 'https://stanford.edu',
      ranking: '2',
      established: '1885',
      campus_size: '8,180 acres',
      accreditation: 'WASC',
      student_faculty_ratio: '5:1',
      acceptance_rate: '4%',
      annual_fees: '$56,169'
    },
    {
      _id: '2',
      institute_name: 'Massachusetts Institute of Technology',
      location: 'Cambridge',
      state: 'Massachusetts',
      affiliation: 'Private Research University',
      description: 'MIT is a private research university in Cambridge, Massachusetts.',
      website: 'https://mit.edu',
      ranking: '1',
      established: '1861',
      campus_size: '168 acres',
      accreditation: 'NECHE',
      student_faculty_ratio: '3:1',
      acceptance_rate: '7%',
      annual_fees: '$55,878'
    },
    {
      _id: '3',
      institute_name: 'Harvard University',
      location: 'Cambridge',
      state: 'Massachusetts',
      affiliation: 'Private Ivy League University',
      description: 'Harvard University is a private Ivy League research university in Cambridge, Massachusetts.',
      website: 'https://harvard.edu',
      ranking: '3',
      established: '1636',
      campus_size: '5,076 acres',
      accreditation: 'NECHE',
      student_faculty_ratio: '6:1',
      acceptance_rate: '5%',
      annual_fees: '$54,002'
    },
    {
      _id: '4',
      institute_name: 'University of California, Berkeley',
      location: 'Berkeley',
      state: 'California',
      affiliation: 'Public Research University',
      description: 'UC Berkeley is a public research university in Berkeley, California.',
      website: 'https://berkeley.edu',
      ranking: '4',
      established: '1868',
      campus_size: '1,232 acres',
      accreditation: 'WASC',
      student_faculty_ratio: '19:1',
      acceptance_rate: '16%',
      annual_fees: '$14,312'
    }
  ];
  
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 pt-24">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Compare Colleges</h1>
      
      {/* Search and add colleges */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-8">
        <h2 className="text-lg font-medium text-gray-900 mb-4">Add Colleges to Compare</h2>
        
        <div className="relative">
          <div className="flex">
            <div className="relative flex-grow">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <FiSearch className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyUp={(e) => e.key === 'Enter' && handleSearch()}
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                placeholder="Search for a college..."
              />
            </div>
            <button
              onClick={handleSearch}
              className="ml-3 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
            >
              Search
            </button>
          </div>
          
          {/* Search results dropdown */}
          {searchQuery && searchResults.length > 0 && (
            <div className="absolute z-10 mt-1 w-full bg-white shadow-lg rounded-md overflow-hidden">
              <ul className="max-h-60 overflow-y-auto py-1">
                {searchResults.map((college) => (
                  <li 
                    key={college._id}
                    className="cursor-pointer hover:bg-gray-100 px-4 py-2"
                    onClick={() => addCollege(college)}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-900">{college.institute_name}</p>
                        {college.location && (
                          <p className="text-xs text-gray-500">
                            <FiMapPin className="inline mr-1" size={10} />
                            {college.location}{college.state ? `, ${college.state}` : ''}
                          </p>
                        )}
                      </div>
                      <button 
                        className="text-primary-600 hover:text-primary-800"
                        title="Add to comparison"
                      >
                        <FiPlus size={18} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        
        {/* Selected colleges for comparison */}
        {selectedColleges.length > 0 && (
          <div className="mt-4">
            <h3 className="text-sm font-medium text-gray-700 mb-2">Selected Colleges:</h3>
            <div className="flex flex-wrap gap-2">
              {selectedColleges.map((college) => (
                <div 
                  key={college._id}
                  className="bg-gray-100 rounded-full px-3 py-1 text-sm flex items-center"
                >
                  <span className="mr-1">{college.institute_name}</span>
                  <button 
                    onClick={() => removeCollege(college._id)}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    <FiX size={16} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Instructions */}
        {selectedColleges.length === 0 && (
          <div className="mt-4 p-4 bg-gray-50 rounded-md">
            <p className="text-sm text-gray-600">
              Search for colleges and add them to compare their features, rankings, fees, and more side by side.
            </p>
          </div>
        )}
      </div>
      
      {/* Comparison table */}
      {selectedColleges.length > 0 ? (
        <CompareColleges colleges={selectedColleges} />
      ) : (
        <div className="bg-white rounded-lg shadow-md p-8 text-center">
          <div className="max-w-md mx-auto">
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Colleges Selected</h3>
            <p className="text-gray-600 mb-6">
              Search and add colleges above to start comparing their features, rankings, and offerings.
            </p>
            <Link
              to="/colleges"
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
            >
              Browse Colleges
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default CompareCollegesPage; 