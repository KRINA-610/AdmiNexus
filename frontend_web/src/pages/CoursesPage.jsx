import { useState, useEffect } from 'react';
import apiService from '../services/api';
import CourseGrid from '../components/CourseGrid';
import CourseFilters from '../components/filters/CourseFilters';
import SearchBar from '../components/ui/SearchBar';
import Pagination from '../components/ui/Pagination';

const CoursesPage = () => {
  const [courses, setCourses] = useState([]);
  const [colleges, setColleges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [totalCourses, setTotalCourses] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  
  // Filters
  const [filters, setFilters] = useState({
    categories: [],
    admissionType: [],
    fees: { min: '', max: '' },
    duration: []
  });
  
  // Available filter options
  const [availableFilters, setAvailableFilters] = useState({
    categories: [],
    admissionTypes: [],
    durations: [],
    feeRanges: []
  });
  
  useEffect(() => {
    // Fetch filter options from API when component mounts
    const fetchFilterOptions = async () => {
      try {
        const response = await apiService.courses.getFilters();
        
        if (response.data) {
          // Convert API response to the format needed by the UI
          const categories = response.data.categories?.map(cat => ({
            value: cat,
            label: cat,
            count: 0 // We don't have counts from API yet
          })) || [];
          
          const admissionTypes = response.data.admission_types?.map(type => ({
            value: type,
            label: type,
            count: 0
          })) || [];
          
          const durations = response.data.durations?.map(dur => ({
            value: dur,
            label: dur,
            count: 0
          })) || [];
          
          // Fee ranges might already be in the right format
          const feeRanges = response.data.fee_ranges || [
            { min: 0, max: 50000, label: 'Under ₹50,000' },
            { min: 50000, max: 100000, label: '₹50,000 - ₹1,00,000' },
            { min: 100000, max: 500000, label: '₹1,00,000 - ₹5,00,000' },
            { min: 500000, max: 1000000, label: 'Above ₹5,00,000' }
          ];
          
          setAvailableFilters({
            categories,
            admissionTypes,
            durations,
            feeRanges
          });
        }
      } catch (error) {
        console.error('Error fetching filter options:', error);
        // Fallback to default values if API fails
        setAvailableFilters({
          categories: [
            { value: 'Engineering', label: 'Engineering', count: 45 },
            { value: 'Medical', label: 'Medical', count: 20 },
            { value: 'Business', label: 'Business', count: 30 },
            { value: 'Arts', label: 'Arts', count: 15 },
            { value: 'Science', label: 'Science', count: 25 }
          ],
          admissionTypes: [
            { value: 'Entrance-based', label: 'Entrance-based', count: 80 },
            { value: 'Merit-based', label: 'Merit-based', count: 55 }
          ],
          durations: [
            { value: '2 years', label: '2 Years', count: 40 },
            { value: '3 years', label: '3 Years', count: 25 },
            { value: '4 years', label: '4 Years', count: 60 },
            { value: '5 years', label: '5 Years', count: 10 }
          ],
          feeRanges: [
            { min: 0, max: 50000, label: 'Under ₹50,000' },
            { min: 50000, max: 100000, label: '₹50,000 - ₹1,00,000' },
            { min: 100000, max: 500000, label: '₹1,00,000 - ₹5,00,000' },
            { min: 500000, max: 1000000, label: 'Above ₹5,00,000' }
          ]
        });
      }
    };
    
    fetchFilterOptions();
    fetchColleges();
    fetchCourses();
  }, [currentPage, filters, searchQuery]);
  
  const fetchColleges = async () => {
    try {
      const response = await apiService.colleges.getAll({ limit: 100 });
      if (response.data && response.data.colleges) {
        setColleges(response.data.colleges);
      }
    } catch (error) {
      console.error('Error fetching colleges:', error);
    }
  };
  
  const fetchCourses = async () => {
    setLoading(true);
    
    try {
      // Prepare query parameters for API
      const params = {
        page: currentPage,
        limit: 12 // Items per page
      };
      
      // Add category filter if selected
      if (filters.categories.length > 0) {
        params.category = filters.categories[0]; // API may only support one category at a time
      }
      
      // Add admission type filter if selected
      if (filters.admissionType.length > 0) {
        params.admission_type = filters.admissionType[0]; // API may only support one at a time
      }
      
      // Add duration filter if selected
      if (filters.duration.length > 0) {
        params.duration = filters.duration[0]; // API may only support one at a time
      }
      
      // Add fee range filter if selected
      if (filters.fees.min && filters.fees.max) {
        params.fees = `${filters.fees.min}-${filters.fees.max}`;
      }
      
      // Fetch courses based on search query or filters
      let response;
      if (searchQuery) {
        response = await apiService.courses.search(searchQuery, params);
      } else {
        response = await apiService.courses.getAll(params);
      }
      
      // Update state with response data
      if (response.data) {
        setCourses(response.data.courses || []);
        setTotalCourses(response.data.total || 0);
        setTotalPages(response.data.total_pages || 1);
      }
    } catch (error) {
      console.error('Error fetching courses:', error);
      setCourses([]);
      setTotalCourses(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  };
  
  const handleSearch = () => {
    setCurrentPage(1); // Reset to first page
    fetchCourses();
  };
  
  const handleApplyFilters = () => {
    setCurrentPage(1); // Reset to first page when filters are applied
    fetchCourses();
  };
  
  const handleResetFilters = () => {
    setFilters({
      categories: [],
      admissionType: [],
      fees: { min: '', max: '' },
      duration: []
    });
    setCurrentPage(1);
    fetchCourses();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Courses</h1>
        <p className="text-gray-600">
          Explore courses from various colleges and institutions across India.
        </p>
      </div>
      
      <div className="lg:grid lg:grid-cols-4 lg:gap-8">
        {/* Filters sidebar */}
        <div className="lg:col-span-1 mb-6 lg:mb-0">
          <CourseFilters 
            filters={filters}
            setFilters={setFilters}
            availableFilters={availableFilters}
            onApplyFilters={handleApplyFilters}
            onResetFilters={handleResetFilters}
            loading={loading}
          />
        </div>
        
        {/* Main content */}
        <div className="lg:col-span-3">
          {/* Search bar */}
          <div className="mb-6">
            <SearchBar 
              value={searchQuery}
              onChange={setSearchQuery}
              onSearch={handleSearch}
              placeholder="Search courses by name, college, etc."
            />
          </div>
          
          {/* Results count */}
          <div className="mb-4">
            <p className="text-gray-600">
              {loading 
                ? 'Loading courses...' 
                : `Showing ${courses.length} of ${totalCourses} courses`}
            </p>
          </div>
          
          {/* Courses grid */}
          <CourseGrid 
            courses={courses}
            colleges={colleges}
            loading={loading}
            showCollegeLink={true}
            emptyMessage="No courses found matching your criteria. Try adjusting your filters."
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
      </div>
    </div>
  );
};

export default CoursesPage; 