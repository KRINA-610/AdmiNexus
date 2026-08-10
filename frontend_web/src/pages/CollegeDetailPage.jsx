import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { FiMapPin, FiGlobe, FiCalendar, FiAward, FiUsers, FiBook, FiArrowLeft } from 'react-icons/fi';
import apiService from '../services/api';
import CourseGrid from '../components/CourseGrid';
import AdmissionCriteriaCard from '../components/ui/AdmissionCriteriaCard';

const CollegeDetailPage = () => {
  const { id } = useParams();
  const [college, setCollege] = useState(null);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [courseLoading, setCourseLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  
  useEffect(() => {
    const fetchCollegeData = async () => {
      try {
        setLoading(true);
        
        // Fetch college details
        const collegeResponse = await apiService.colleges.getById(id);
        setCollege(collegeResponse.data);
        
        // Fetch courses offered by this college
        const coursesResponse = await apiService.colleges.getCourses(id);
        setCourses(coursesResponse.data);
      } catch (error) {
        console.error('Error fetching college details:', error);
      } finally {
        setLoading(false);
        setCourseLoading(false);
      }
    };
    
    if (id) {
      fetchCollegeData();
    }
  }, [id]);
  
  // Generate a fallback image based on the college name
  const getFallbackImageUrl = (name) => {
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(
      name || 'College'
    )}&background=1a5fe3&color=fff&size=150`;
  };
  
  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="h-64 bg-gray-200 rounded mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="h-32 bg-gray-200 rounded"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }
  
  if (!college) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">College Not Found</h1>
          <p className="mb-6">The college you're looking for doesn't exist or has been removed.</p>
          <Link 
            to="/colleges" 
            className="inline-flex items-center text-primary-600 hover:text-primary-700"
          >
            <FiArrowLeft className="mr-2" /> Back to Colleges
          </Link>
        </div>
      </div>
    );
  }
  
  // College info and meta data
  const {
    institute_name,
    location,
    state,
    affiliation,
    description,
    established,
    website,
    ranking,
    accreditation,
    campus_size,
    facilities,
    departments,
    admission_process,
    imageUrl
  } = college;
  
  // Determine image URL, potentially from a real image if available
  const collegeImageUrl = imageUrl || getFallbackImageUrl(institute_name);
  
  // Format facilities if available
  const facilitiesList = facilities ? 
    (Array.isArray(facilities) ? facilities : facilities.split(',').map(f => f.trim())) 
    : [];
    
  // Format departments if available  
  const departmentsList = departments ? 
    (Array.isArray(departments) ? departments : departments.split(',').map(d => d.trim())) 
    : [];
  
  // Admission criteria mock data (could come from API in real implementation)
  const admissionCriteria = {
    'Eligibility': [
      'Minimum 60% aggregate in 10+2 or equivalent examination',
      'For reserved categories, 55% aggregate is required',
      'Mathematics and Physics as compulsory subjects in 10+2'
    ],
    'Entrance Exams': [
      'JEE Main for B.Tech programs',
      'NEET for medical courses',
      'CAT/XAT/MAT for management courses'
    ],
    'Documents Required': [
      '10th and 12th Mark sheets and Certificates',
      'Transfer Certificate',
      'Character Certificate',
      'Migration Certificate',
      'Passport size photographs',
      'Domicile Certificate (if applicable)',
      'Category Certificate (if applicable)'
    ]
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Breadcrumb */}
      <div className="mb-6">
        <Link 
          to="/colleges" 
          className="inline-flex items-center text-sm text-primary-600 hover:text-primary-700"
        >
          <FiArrowLeft className="mr-1" /> Back to Colleges
        </Link>
      </div>
      
      {/* College header */}
      <div className="mb-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{institute_name}</h1>
            
            <div className="flex flex-wrap items-center mb-4 text-gray-600">
              {location && (
                <div className="flex items-center mr-4 mb-2">
                  <FiMapPin className="mr-1" />
                  <span>{location}{state ? `, ${state}` : ''}</span>
                </div>
              )}
              
              {established && (
                <div className="flex items-center mr-4 mb-2">
                  <FiCalendar className="mr-1" />
                  <span>Est. {established}</span>
                </div>
              )}
              
              {affiliation && (
                <div className="inline-block mb-2">
                  <span className="badge-blue">{affiliation}</span>
                </div>
              )}
            </div>
            
            <p className="text-gray-700 mb-4">{description}</p>
            
            {website && (
              <a 
                href={website.startsWith('http') ? website : `https://${website}`}
                target="_blank" 
                rel="noopener noreferrer" 
                className="inline-flex items-center text-primary-600 hover:text-primary-700 hover:underline"
              >
                <FiGlobe className="mr-1" /> Visit Official Website
              </a>
            )}
          </div>
          
          <div>
            <div className="aspect-w-16 aspect-h-9 bg-gray-200 rounded-lg overflow-hidden">
              <img
                src={collegeImageUrl}
                alt={institute_name}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = getFallbackImageUrl(institute_name);
                }}
              />
            </div>
          </div>
        </div>
      </div>
      
      {/* Tabs navigation */}
      <div className="border-b border-gray-200 mb-8">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('overview')}
            className={`
              py-4 px-1 border-b-2 font-medium text-sm
              ${activeTab === 'overview'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}
            `}
          >
            Overview
          </button>
          
          <button
            onClick={() => setActiveTab('courses')}
            className={`
              py-4 px-1 border-b-2 font-medium text-sm
              ${activeTab === 'courses'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}
            `}
          >
            Courses Offered
          </button>
          
          <button
            onClick={() => setActiveTab('admission')}
            className={`
              py-4 px-1 border-b-2 font-medium text-sm
              ${activeTab === 'admission'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}
            `}
          >
            Admission Process
          </button>
        </nav>
      </div>
      
      {/* Tab content */}
      <div>
        {/* Overview tab */}
        {activeTab === 'overview' && (
          <div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-8">
              {/* Rankings */}
              {ranking && (
                <div className="bg-white p-6 rounded-lg shadow-md">
                  <div className="flex items-center mb-4">
                    <span className="p-2 bg-primary-100 rounded-full mr-3">
                      <FiAward className="h-5 w-5 text-primary-600" />
                    </span>
                    <h3 className="text-lg font-medium">Rankings</h3>
                  </div>
                  <p className="text-gray-700">
                    {typeof ranking === 'number' 
                      ? `National Rank: ${ranking}` 
                      : ranking}
                  </p>
                  {accreditation && (
                    <p className="text-gray-700 mt-2">
                      Accreditation: {accreditation}
                    </p>
                  )}
                </div>
              )}
              
              {/* Campus */}
              <div className="bg-white p-6 rounded-lg shadow-md">
                <div className="flex items-center mb-4">
                  <span className="p-2 bg-primary-100 rounded-full mr-3">
                    <FiMapPin className="h-5 w-5 text-primary-600" />
                  </span>
                  <h3 className="text-lg font-medium">Campus</h3>
                </div>
                {campus_size && (
                  <p className="text-gray-700 mb-2">
                    Size: {campus_size}
                  </p>
                )}
                {location && (
                  <p className="text-gray-700">
                    Location: {location}{state ? `, ${state}` : ''}
                  </p>
                )}
              </div>
              
              {/* Departments */}
              <div className="bg-white p-6 rounded-lg shadow-md">
                <div className="flex items-center mb-4">
                  <span className="p-2 bg-primary-100 rounded-full mr-3">
                    <FiBook className="h-5 w-5 text-primary-600" />
                  </span>
                  <h3 className="text-lg font-medium">Departments</h3>
                </div>
                {departmentsList.length > 0 ? (
                  <ul className="text-gray-700 space-y-1">
                    {departmentsList.slice(0, 5).map((dept, index) => (
                      <li key={index}>{dept}</li>
                    ))}
                    {departmentsList.length > 5 && (
                      <li className="text-primary-600">+{departmentsList.length - 5} more</li>
                    )}
                  </ul>
                ) : (
                  <p className="text-gray-500">No department information available</p>
                )}
              </div>
            </div>
            
            {/* Facilities */}
            {facilitiesList.length > 0 && (
              <div className="mb-8">
                <h3 className="text-xl font-bold text-gray-900 mb-4">Facilities</h3>
                <div className="bg-white p-6 rounded-lg shadow-md">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {facilitiesList.map((facility, index) => (
                      <div key={index} className="flex items-center">
                        <span className="h-2 w-2 bg-primary-500 rounded-full mr-2"></span>
                        <span className="text-gray-700">{facility}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
            
            {/* Contact Info can be added here */}
          </div>
        )}
        
        {/* Courses tab */}
        {activeTab === 'courses' && (
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-6">Courses Offered</h2>
            
            <CourseGrid 
              courses={courses} 
              loading={courseLoading} 
              emptyMessage="No courses information available for this college."
            />
          </div>
        )}
        
        {/* Admission Process tab */}
        {activeTab === 'admission' && (
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-6">Admission Process</h2>
            
            {admission_process ? (
              <div className="bg-white p-6 rounded-lg shadow-md mb-8">
                <p className="text-gray-700 whitespace-pre-line">{admission_process}</p>
              </div>
            ) : (
              <div className="bg-white p-6 rounded-lg shadow-md mb-8">
                <p className="text-gray-500">No specific admission process information available.</p>
              </div>
            )}
            
            <h3 className="text-lg font-bold text-gray-900 mb-4">Admission Criteria</h3>
            <div className="space-y-4">
              <AdmissionCriteriaCard 
                title="Eligibility" 
                criteria={admissionCriteria.Eligibility}
                initiallyExpanded={true}
              />
              
              <AdmissionCriteriaCard 
                title="Entrance Exams" 
                criteria={admissionCriteria["Entrance Exams"]}
              />
              
              <AdmissionCriteriaCard 
                title="Documents Required" 
                criteria={admissionCriteria["Documents Required"]}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CollegeDetailPage; 