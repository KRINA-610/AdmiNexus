
import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FiSearch, FiX, FiPlus, FiMapPin } from 'react-icons/fi';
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
  const navigate = useNavigate();

  // Fetch all real colleges from MongoDB
  useEffect(() => {
    const fetchColleges = async () => {
      try {
        setLoading(true);

        const response = await apiService.colleges.getAll({
          limit: 50
        });

        setColleges(response.data?.colleges || []);
      } catch (error) {
        console.error('Error fetching colleges:', error);
        setColleges([]);
      } finally {
        setLoading(false);
      }
    };

    fetchColleges();
  }, []);

  // Fetch selected colleges from URL IDs
  useEffect(() => {
    const fetchCollegesByIds = async () => {
      const searchParams = new URLSearchParams(location.search);
      const collegeIds = searchParams.getAll('ids');

      if (collegeIds.length === 0) {
        setSelectedColleges([]);
        return;
      }

      try {
        setLoading(true);

        const responses = await Promise.all(
          collegeIds.map(id => apiService.colleges.getById(id))
        );

        const collegesData = responses
          .map(response => response.data?.college || response.data)
          .filter(college => college && college._id);

        setSelectedColleges(collegesData);
      } catch (error) {
        console.error('Error fetching selected colleges:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchCollegesByIds();
  }, [location.search]);

  // Search colleges
  const handleSearch = async () => {
    const query = searchQuery.trim();

    if (!query) {
      setSearchResults([]);
      return;
    }

    try {
      setIsSearching(true);

      const response = await apiService.colleges.search(query, {
        limit: 10
      });

      let results = response.data?.colleges || [];

      // Search in already fetched real college records if needed
      if (results.length === 0) {
        results = colleges.filter(college =>
          (college.institute_name || college.name || '')
            .toLowerCase()
            .includes(query.toLowerCase())
        );
      }

      setSearchResults(results);
    } catch (error) {
      console.error('College search failed:', error);
      setSearchResults(
        colleges.filter(college =>
          (college.institute_name || college.name || '')
            .toLowerCase()
            .includes(query.toLowerCase())
        )
      );
    } finally {
      setIsSearching(false);
    }
  };

  // Update selected college IDs in URL
  const updateURLWithCollegeIds = (ids) => {
    const searchParams = new URLSearchParams();

    ids.forEach(id => {
      searchParams.append('ids', id);
    });

    const queryString = searchParams.toString();

    navigate({
      pathname: location.pathname,
      search: queryString ? `?${queryString}` : ''
    });
  };

  // Add college to comparison
  const addCollege = (college) => {
    const collegeId = college._id;

    if (!collegeId) return;

    if (selectedColleges.some(c => c._id === collegeId)) {
      return;
    }

    if (selectedColleges.length >= 4) {
      alert('You can compare up to 4 colleges at a time');
      return;
    }

    const updatedColleges = [...selectedColleges, college];

    setSelectedColleges(updatedColleges);
    setSearchQuery('');
    setSearchResults([]);

    updateURLWithCollegeIds(
      updatedColleges.map(c => c._id)
    );
  };

  // Remove college from comparison
  const removeCollege = (collegeId) => {
    const updatedColleges = selectedColleges.filter(
      college => college._id !== collegeId
    );

    setSelectedColleges(updatedColleges);

    updateURLWithCollegeIds(
      updatedColleges.map(c => c._id)
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 pt-24">

      <h1 className="text-3xl font-bold text-gray-900 mb-8">
        Compare Colleges
      </h1>

      {/* Search and add colleges */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-8">

        <h2 className="text-lg font-medium text-gray-900 mb-4">
          Add Colleges to Compare
        </h2>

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
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                placeholder="Search for a college..."
              />

            </div>

            <button
              onClick={handleSearch}
              disabled={isSearching}
              className="ml-3 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary-600 hover:bg-primary-700 disabled:opacity-50"
            >
              {isSearching ? 'Searching...' : 'Search'}
            </button>
          </div>

          {/* Search results */}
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
                        <p className="text-sm font-medium text-gray-900">
                          {college.institute_name || college.name}
                        </p>

                        {college.location && (
                          <p className="text-xs text-gray-500">
                            <FiMapPin className="inline mr-1" size={10} />
                            {college.location}
                            {college.state ? `, ${college.state}` : ''}
                          </p>
                        )}
                      </div>

                      <FiPlus size={18} className="text-primary-600" />

                    </div>

                  </li>
                ))}

              </ul>
            </div>
          )}

          {searchQuery && !isSearching && searchResults.length === 0 && (
            <p className="mt-3 text-sm text-gray-500">
              No colleges found. Please try another name.
            </p>
          )}

        </div>

        {/* Selected colleges */}
        {selectedColleges.length > 0 && (
          <div className="mt-4">

            <h3 className="text-sm font-medium text-gray-700 mb-2">
              Selected Colleges:
            </h3>

            <div className="flex flex-wrap gap-2">

              {selectedColleges.map((college) => (
                <div
                  key={college._id}
                  className="bg-gray-100 rounded-full px-3 py-1 text-sm flex items-center"
                >

                  <span className="mr-1">
                    {college.institute_name || college.name}
                  </span>

                  <button
                    onClick={() => removeCollege(college._id)}
                    className="text-gray-500 hover:text-gray-700"
                    title="Remove college"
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
              Search for colleges and add them to compare their available information.
            </p>
          </div>
        )}

      </div>

      {/* Comparison table */}
      {loading ? (
        <div className="text-center py-8">
          Loading colleges...
        </div>
      ) : selectedColleges.length > 0 ? (

        <CompareColleges colleges={selectedColleges} />

      ) : (

        <div className="bg-white rounded-lg shadow-md p-8 text-center">

          <div className="max-w-md mx-auto">

            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No Colleges Selected
            </h3>

            <p className="text-gray-600 mb-6">
              Search and add colleges above to start comparing them.
            </p>

            <Link
              to="/colleges"
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary-600 hover:bg-primary-700"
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
