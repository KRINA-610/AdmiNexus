import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FiSearch, FiArrowRight, FiChevronRight, FiCheck, FiUser, FiBookOpen, FiServer } from 'react-icons/fi';
import apiService from '../services/api';
import CollegeCard from '../components/ui/CollegeCard';
import CourseCard from '../components/ui/CourseCard';

const HomePage = () => {
  const [featuredColleges, setFeaturedColleges] = useState([]);
  const [featuredCourses, setFeaturedCourses] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [apiStatus, setApiStatus] = useState({
    mongoDbConnected: false,
    timestamp: null
  });
  
  useEffect(() => {
    const checkApiStatus = async () => {
      try {
        const response = await apiService.getApiStatus();
        setApiStatus({
          mongoDbConnected: response.data?.mongodb_connected || false,
          timestamp: response.data?.timestamp || new Date().toISOString()
        });
        console.log('API Status:', response.data);
      } catch (error) {
        console.error('Failed to check API status:', error);
      }
    };
    
    checkApiStatus();
  }, []);
  
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Fetch featured colleges (limit to 4)
        const collegesResponse = await apiService.colleges.getAll({ limit: 4 });
        
        if (collegesResponse.data && collegesResponse.data.colleges) {
          setFeaturedColleges(collegesResponse.data.colleges);
        } else if (Array.isArray(collegesResponse.data)) {
          // Handle case where API returns array directly
          setFeaturedColleges(collegesResponse.data);
        } else {
          console.warn('Unexpected colleges data structure:', collegesResponse.data);
          setFeaturedColleges([]);
        }
        
        // Fetch featured courses (limit to 4)
        const coursesResponse = await apiService.courses.getAll({ limit: 4 });
        
        if (coursesResponse.data && coursesResponse.data.courses) {
          setFeaturedCourses(coursesResponse.data.courses);
        } else if (Array.isArray(coursesResponse.data)) {
          // Handle case where API returns array directly
          setFeaturedCourses(coursesResponse.data);
        } else {
          console.warn('Unexpected courses data structure:', coursesResponse.data);
          setFeaturedCourses([]);
        }
      } catch (error) {
        console.error('Error fetching homepage data:', error);
        // Set mock data if API call fails
        setFeaturedColleges(mockColleges);
        setFeaturedCourses(mockCourses);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, []);
  
  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      // Redirect to colleges page with search query
      window.location.href = `/colleges?search=${encodeURIComponent(searchQuery)}`;
    }
  };
  
  // Mock data for fallback
  const mockColleges = [
    {
      _id: '1',
      college_id: '1',
      institute_name: 'Stanford University',
      location: 'Stanford, California',
      state: 'California',
      affiliation: 'Private Research University',
      description: 'Stanford University is a private research university in Stanford, California. The university was founded in 1885 by Leland and Jane Stanford in memory of their only child.',
      website: 'https://stanford.edu',
      ranking: '2'
    },
    {
      _id: '2',
      college_id: '2',
      institute_name: 'Massachusetts Institute of Technology',
      location: 'Cambridge',
      state: 'Massachusetts',
      affiliation: 'Private Research University',
      description: 'MIT is a private research university in Cambridge, Massachusetts, founded in 1861. Known for its rigorous standards and excellence in scientific and technological research.',
      website: 'https://mit.edu',
      ranking: '1'
    },
    {
      _id: '3',
      college_id: '3',
      institute_name: 'Harvard University',
      location: 'Cambridge',
      state: 'Massachusetts',
      affiliation: 'Private Ivy League University',
      description: 'Harvard University is a private Ivy League research university in Cambridge, Massachusetts. Established in 1636, it is the oldest institution of higher learning in the United States.',
      website: 'https://harvard.edu',
      ranking: '3'
    },
    {
      _id: '4',
      college_id: '4',
      institute_name: 'University of California, Berkeley',
      location: 'Berkeley',
      state: 'California',
      affiliation: 'Public Research University',
      description: 'UC Berkeley is a public research university in Berkeley, California. Founded in 1868, it is the flagship campus of the University of California system.',
      website: 'https://berkeley.edu',
      ranking: '4'
    }
  ];
  
  const mockCourses = [
    {
      _id: '1',
      course_id: '1',
      course_name: 'Computer Science and Engineering',
      name: 'Computer Science and Engineering',
      category: 'Engineering',
      college_id: '1',
      college_name: 'Stanford University',
      Duration: '4 years',
      duration: '4 years',
      Fee: '$52,000 per year',
      fees: '$52,000 per year',
      admission_type: 'Entrance-based'
    },
    {
      _id: '2',
      course_id: '2',
      course_name: 'Mechanical Engineering',
      name: 'Mechanical Engineering',
      category: 'Engineering',
      college_id: '2',
      college_name: 'Massachusetts Institute of Technology',
      Duration: '4 years',
      duration: '4 years',
      Fee: '$55,000 per year',
      fees: '$55,000 per year',
      admission_type: 'Entrance-based'
    },
    {
      _id: '3',
      course_id: '3',
      course_name: 'Business Administration',
      name: 'Business Administration',
      category: 'Business',
      college_id: '3',
      college_name: 'Harvard University',
      Duration: '2 years',
      duration: '2 years',
      Fee: '$72,000 per year',
      fees: '$72,000 per year',
      admission_type: 'Merit-based'
    },
    {
      _id: '4',
      course_id: '4',
      course_name: 'Data Science',
      name: 'Data Science',
      category: 'Computer Science',
      college_id: '4',
      college_name: 'University of California, Berkeley',
      Duration: '4 years',
      duration: '4 years',
      Fee: '$45,000 per year',
      fees: '$45,000 per year',
      admission_type: 'Entrance-based'
    }
  ];
  
  return (
    <div className="pt-16"> {/* Add top padding to account for fixed navbar */}
      {/* Hero section */}
      <section className="bg-gradient-to-r from-primary-700 to-primary-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-28">
          <div className="md:flex md:items-center md:justify-between">
            <div className="md:w-1/2 md:pr-8">
              <h1 className="text-4xl md:text-5xl font-bold mb-6 leading-tight">
                Find Your Perfect College and Course
              </h1>
              <p className="text-xl md:text-2xl mb-8 text-primary-100">
                Navigate your academic journey with confidence. Explore, compare, and choose from thousands of colleges and courses.
              </p>
              
              {/* Search bar */}
              <div className="mb-8">
                <form onSubmit={handleSearch} className="flex">
                  <div className="relative flex-grow">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <FiSearch className="h-5 w-5 text-gray-500" />
                    </div>
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="block w-full pl-10 pr-3 py-3 border border-transparent rounded-l-md leading-5 bg-white placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-base"
                      placeholder="Search for colleges, courses..."
                    />
                  </div>
                  <button
                    type="submit"
                    className="flex items-center justify-center px-6 border border-transparent rounded-r-md shadow-sm text-base font-medium text-white bg-primary-600 hover:bg-primary-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                  >
                    Search
                  </button>
                </form>
              </div>
              
              {/* Quick links */}
              <div className="flex flex-wrap gap-4">
                <Link 
                  to="/colleges" 
                  className="inline-flex items-center text-primary-100 hover:text-white"
                >
                  <span>Browse Colleges</span>
                  <FiChevronRight className="ml-1 h-4 w-4" />
                </Link>
                <Link 
                  to="/courses" 
                  className="inline-flex items-center text-primary-100 hover:text-white"
                >
                  <span>Explore Courses</span>
                  <FiChevronRight className="ml-1 h-4 w-4" />
                </Link>
                <Link 
                  to="/compare-colleges" 
                  className="inline-flex items-center text-primary-100 hover:text-white"
                >
                  <span>Compare Colleges</span>
                  <FiChevronRight className="ml-1 h-4 w-4" />
                </Link>
              </div>
            </div>
            
            {/* Hero image or illustration could go here */}
            <div className="mt-8 md:mt-0 md:w-1/2">
              <img 
                src="/images/hero-image.svg" 
                alt="College students studying" 
                className="w-full h-auto"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.style.display = 'none';
                }}
              />
            </div>
          </div>
        </div>
      </section>
      
      {/* Database connection status */}
      {!apiStatus.mongoDbConnected && (
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mt-4 mx-auto max-w-7xl">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-yellow-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-yellow-700">
                MongoDB connection is not available. Using local fallback data.
              </p>
            </div>
          </div>
        </div>
      )}
      
      {/* Featured colleges section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center mb-8">
            <h2 className="text-3xl font-bold text-gray-900">Featured Colleges</h2>
            <Link 
              to="/colleges" 
              className="inline-flex items-center text-primary-600 hover:text-primary-700"
            >
              <span>View all</span>
              <FiArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </div>
          
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[...Array(4)].map((_, index) => (
                <div key={index} className="animate-pulse">
                  <div className="bg-gray-300 h-48 rounded-t-lg"></div>
                  <div className="bg-white p-4 border border-gray-200 rounded-b-lg">
                    <div className="h-6 bg-gray-300 rounded w-3/4 mb-3"></div>
                    <div className="h-4 bg-gray-300 rounded w-1/2 mb-2"></div>
                    <div className="h-4 bg-gray-300 rounded w-5/6 mb-2"></div>
                    <div className="h-4 bg-gray-300 rounded w-2/3"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {(featuredColleges.length > 0 ? featuredColleges : mockColleges).map(college => (
                <CollegeCard key={college._id || college.college_id} college={college} />
              ))}
            </div>
          )}
        </div>
      </section>
      
      {/* Featured courses section */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center mb-8">
            <h2 className="text-3xl font-bold text-gray-900">Popular Courses</h2>
            <Link 
              to="/courses" 
              className="inline-flex items-center text-primary-600 hover:text-primary-700"
            >
              <span>View all</span>
              <FiArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </div>
          
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[...Array(4)].map((_, index) => (
                <div key={index} className="animate-pulse">
                  <div className="bg-white p-6 border border-gray-200 rounded-lg">
                    <div className="h-6 bg-gray-300 rounded w-3/4 mb-3"></div>
                    <div className="h-4 bg-gray-300 rounded w-1/2 mb-2"></div>
                    <div className="h-4 bg-gray-300 rounded w-5/6 mb-4"></div>
                    <div className="h-10 bg-gray-300 rounded"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {(featuredCourses.length > 0 ? featuredCourses : mockCourses).map(course => (
                <CourseCard key={course._id || course.course_id} course={course} />
              ))}
            </div>
          )}
        </div>
      </section>
      
      {/* Features section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Why Choose AdmiNexus?</h2>
            <p className="max-w-3xl mx-auto text-lg text-gray-600">
              We help students make informed decisions about their academic future with comprehensive tools and resources.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-gray-50 p-6 rounded-lg">
              <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center text-primary-600 mb-4">
                <FiSearch className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Comprehensive Database</h3>
              <p className="text-gray-600">
                Access information on thousands of colleges and courses across the country, with detailed profiles and up-to-date information.
              </p>
            </div>
            
            <div className="bg-gray-50 p-6 rounded-lg">
              <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center text-primary-600 mb-4">
                <FiServer className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Powerful Comparison Tools</h3>
              <p className="text-gray-600">
                Compare colleges and courses side by side to make the best decision for your future academic journey.
              </p>
            </div>
            
            <div className="bg-gray-50 p-6 rounded-lg">
              <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center text-primary-600 mb-4">
                <FiUser className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Personalized Recommendations</h3>
              <p className="text-gray-600">
                Get college and course recommendations tailored to your preferences, academic history, and career goals.
              </p>
            </div>
          </div>
        </div>
      </section>
      
      {/* CTA section */}
      <section className="py-16 bg-primary-700 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold mb-6">Ready to Find Your Perfect College?</h2>
          <p className="max-w-2xl mx-auto text-xl mb-8 text-primary-100">
            Start exploring thousands of colleges and courses to find the perfect match for your academic goals.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <Link 
              to="/colleges" 
              className="inline-flex items-center justify-center px-8 py-3 border border-transparent text-base font-medium rounded-md text-primary-700 bg-white hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-primary-700 focus:ring-white"
            >
              Explore Colleges
            </Link>
            <Link 
              to="/register" 
              className="inline-flex items-center justify-center px-8 py-3 border border-white text-base font-medium rounded-md text-white hover:bg-primary-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-primary-700 focus:ring-white"
            >
              Create Account
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage; 