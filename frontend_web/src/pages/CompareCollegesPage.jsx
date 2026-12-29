
import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  FiSearch,
  FiX,
  FiPlus,
  FiMapPin
} from 'react-icons/fi';

import apiService from '../services/api';
import CompareColleges from '../components/ui/CompareColleges';

const CompareCollegesPage = () => {
  const [colleges, setColleges] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedColleges, setSelectedColleges] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState('');

  const location = useLocation();
  const navigate = useNavigate();

  // Prevent older API requests from overwriting latest selection
  const requestIdRef = useRef(0);

  // Always prefer backend college_id over MongoDB _id
  const getCollegeId = (college) => {
    if (!college) return null;

    return (
      college.college_id ||
      (typeof college._id === 'string'
        ? college._id
        : college._id?.$oid) ||
      null
    );
  };

  const getCollegeName = (college) => {
    return (
      college?.institute_name ||
      college?.name ||
      'Unnamed College'
    );
  };

  // Fetch all colleges
  useEffect(() => {
    const fetchColleges = async () => {
      try {
        const response = await apiService.colleges.getAll({
          limit: 50
        });

        setColleges(response.data?.colleges || []);
      } catch (error) {
        console.error('Error fetching colleges:', error);
      }
    };

    fetchColleges();
  }, []);

  // Restore selected colleges from URL
  useEffect(() => {
    const fetchSelectedColleges = async () => {
      const currentRequest = ++requestIdRef.current;

      const searchParams = new URLSearchParams(location.search);
      const collegeIds = [...new Set(searchParams.getAll('ids'))];

      if (collegeIds.length === 0) {
        setSelectedColleges([]);
        return;
      }

      try {
        setLoading(true);

        const responses = await Promise.all(
          collegeIds.map(async (id) => {
            try {
              const response = await apiService.colleges.getById(id);

              return response.data?.college || response.data;
            } catch (error) {
              console.error(`Unable to fetch college ${id}: `, error);
              return null;
            }
          })
        );

        if (currentRequest !== requestIdRef.current) return;

        const validColleges = responses.filter(
          college => college && getCollegeId(college)
        );

        setSelectedColleges(validColleges);
      } catch (error) {
        console.error('Error fetching selected colleges:', error);
      } finally {
        if (currentRequest === requestIdRef.current) {
          setLoading(false);
        }
      }
    };

    fetchSelectedColleges();

    return () => {
      requestIdRef.current++;
    };
  }, [location.search]);

  // Search colleges
  const handleSearch = async () => {
    const query = searchQuery.trim();

    if (!query) {
      setSearchResults([]);
      setSearchError('');
      return;
    }

    try {
      setIsSearching(true);
      setSearchError('');

      const response = await apiService.colleges.search(query, {
        limit: 10
      });

      const results = response.data?.colleges || [];

      setSearchResults(results);

      if (results.length === 0) {
        setSearchError('No colleges found.');
      }
    } catch (error) {
      console.error('Error searching colleges:', error);

      const filtered = colleges.filter(college => {
        const name = getCollegeName(college).toLowerCase();
        const city = (
          college.city || college.location || ''
        ).toLowerCase();

        return (
          name.includes(query.toLowerCase()) ||
          city.includes(query.toLowerCase())
        );
      });

      setSearchResults(filtered);

      if (filtered.length === 0) {
        setSearchError('Unable to search colleges. Please try again.');
      }
    } finally {
      setIsSearching(false);
    }
  };

  // Update URL without losing existing college IDs
  const updateURLWithCollegeIds = (ids) => {
    const searchParams = new URLSearchParams();

    ids.forEach(id => {
      if (id) {
        searchParams.append('ids', id);
      }
    });

    navigate(
      `${location.pathname}?${searchParams.toString()} `,
      { replace: true }
    );
  };

  // Add college without removing previously selected colleges
  const addCollege = (college) => {
    const collegeId = getCollegeId(college);

    if (!collegeId) {
      setSearchError('College ID not found.');
      return;
    }

    setSelectedColleges(previous => {
      const alreadySelected = previous.some(
        item => getCollegeId(item) === collegeId
      );

      if (alreadySelected) {
        return previous;
      }

      if (previous.length >= 4) {
        alert('You can compare up to 4 colleges at a time.');
        return previous;
      }

      const updatedColleges = [...previous, college];

      updateURLWithCollegeIds(
        updatedColleges.map(item => getCollegeId(item))
      );

      return updatedColleges;
    });

    setSearchQuery('');
    setSearchResults([]);
    setSearchError('');
  };

  // Remove college
  const removeCollege = (collegeId) => {
    const updatedColleges = selectedColleges.filter(
      college => getCollegeId(college) !== collegeId
    );

    setSelectedColleges(updatedColleges);

    updateURLWithCollegeIds(
      updatedColleges.map(item => getCollegeId(item))
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 pt-24">

      <h1 className="text-3xl font-bold text-gray-900 mb-8">
        Compare Colleges
      </h1>

      {/* Search and Add Colleges */}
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
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchResults([]);
                  setSearchError('');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleSearch();
                  }
                }}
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

          {/* Search Results */}
          {searchResults.length > 0 && (
            <div className="absolute z-10 mt-1 w-full bg-white shadow-lg rounded-md overflow-hidden border">

              <ul className="max-h-60 overflow-y-auto py-1">

                {searchResults.map((college, index) => {
                  const collegeId = getCollegeId(college);

                  const alreadySelected = selectedColleges.some(
                    item => getCollegeId(item) === collegeId
                  );

                  return (
                    <li
                      key={collegeId || index}
                      className="px-4 py-3 hover:bg-gray-100"
                    >

                      <div className="flex items-center justify-between">

                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {getCollegeName(college)}
                          </p>

                          {(college.location || college.city) && (
                            <p className="text-xs text-gray-500 mt-1">
                              <FiMapPin className="inline mr-1" size={10} />
                              {college.location || college.city}
                              {college.state &&
                                !college.location?.includes(college.state)
                                ? `, ${college.state} `
                                : ''}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          disabled={alreadySelected}
                          onClick={() => addCollege(college)}
                          className="text-primary-600 font-medium flex items-center gap-1 disabled:text-green-600"
                        >
                          {alreadySelected ? (
                            'Added'
                          ) : (
                            <>
                              <FiPlus size={18} />
                              Add
                            </>
                          )}
                        </button>

                      </div>

                    </li>
                  );
                })}

              </ul>

            </div>
          )}

          {searchError && (
            <p className="mt-3 text-sm text-red-600">
              {searchError}
            </p>
          )}

        </div>

        {/* Selected Colleges */}
        {selectedColleges.length > 0 && (
          <div className="mt-4">

            <h3 className="text-sm font-medium text-gray-700 mb-2">
              Selected Colleges ({selectedColleges.length}/4):
            </h3>

            <div className="flex flex-wrap gap-2">

              {selectedColleges.map((college, index) => {
                const collegeId = getCollegeId(college);

                return (
                  <div
                    key={collegeId || index}
                    className="bg-gray-100 rounded-full px-3 py-1 text-sm flex items-center"
                  >

                    <span className="mr-2">
                      {getCollegeName(college)}
                    </span>

                    <button
                      type="button"
                      onClick={() => removeCollege(collegeId)}
                      className="text-gray-500 hover:text-red-600"
                      title="Remove college"
                    >
                      <FiX size={16} />
                    </button>

                  </div>
                );
              })}

            </div>

          </div>
        )}

        {selectedColleges.length === 0 && (
          <div className="mt-4 p-4 bg-gray-50 rounded-md">
            <p className="text-sm text-gray-600">
              Search for colleges and add them to compare their features,
              rankings, fees, and more side by side.
            </p>
          </div>
        )}

        {loading && (
          <p className="mt-3 text-sm text-gray-500">
            Loading colleges...
          </p>
        )}

      </div>

      {/* Comparison Table */}
      {selectedColleges.length > 0 ? (

        <CompareColleges colleges={selectedColleges} />

      ) : (

        <div className="bg-white rounded-lg shadow-md p-8 text-center">

          <div className="max-w-md mx-auto">

            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No Colleges Selected
            </h3>

            <p className="text-gray-600 mb-6">
              Search and add colleges above to start comparing their
              features, rankings, and offerings.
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