import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { FiArrowLeft, FiCalendar, FiClock, FiDollarSign, FiUsers, FiBook, FiExternalLink } from 'react-icons/fi';
import { format, isValid, parseISO } from 'date-fns';
import apiService from '../services/api';
import AdmissionCriteriaCard from '../components/ui/AdmissionCriteriaCard';

const CourseDetailPage = () => {
  const { id } = useParams();
  const [course, setCourse] = useState(null);
  const [college, setCollege] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  
  useEffect(() => {
    const fetchCourseData = async () => {
      try {
        setLoading(true);
        
        // Fetch course details
        const courseResponse = await apiService.courses.getById(id);
        setCourse(courseResponse.data);
        
        // If course has college_id, fetch college details
        if (courseResponse.data?.college_id) {
          const collegeResponse = await apiService.colleges.getById(courseResponse.data.college_id);
          setCollege(collegeResponse.data);
        }
      } catch (error) {
        console.error('Error fetching course details:', error);
      } finally {
        setLoading(false);
      }
    };
    
    if (id) {
      fetchCourseData();
    }
  }, [id]);
  
  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="h-48 bg-gray-200 rounded mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="h-32 bg-gray-200 rounded"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }
  
  if (!course) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Course Not Found</h1>
          <p className="mb-6">The course you're looking for doesn't exist or has been removed.</p>
          <Link 
            to="/courses" 
            className="inline-flex items-center text-primary-600 hover:text-primary-700"
          >
            <FiArrowLeft className="mr-2" /> Back to Courses
          </Link>
        </div>
      </div>
    );
  }
  
  // Course info
  const {
    course_name,
    category,
    sub_category,
    college_id,
    admission_type,
    Duration,
    Seats,
    Fee,
    Deadline,
    eligibility_criteria,
    syllabus,
    Link: courseLink,
    description,
    admission_requirements
  } = course;
  
  // Format deadline date if it's valid
  const formattedDeadline = Deadline && isValid(parseISO(Deadline))
    ? format(parseISO(Deadline), 'MMMM dd, yyyy')
    : Deadline || 'Not specified';
  
  // Time remaining until deadline
  const getTimeRemaining = () => {
    if (!Deadline || !isValid(parseISO(Deadline))) return null;
    
    const deadline = parseISO(Deadline);
    const now = new Date();
    
    if (deadline < now) return 'Application deadline has passed';
    
    const daysRemaining = Math.ceil((deadline - now) / (1000 * 60 * 60 * 24));
    
    if (daysRemaining <= 30) {
      return `${daysRemaining} day${daysRemaining !== 1 ? 's' : ''} left to apply`;
    } else {
      const monthsRemaining = Math.floor(daysRemaining / 30);
      return `${monthsRemaining} month${monthsRemaining !== 1 ? 's' : ''} left to apply`;
    }
  };
  
  const timeRemaining = getTimeRemaining();
  
  // Format syllabus for display (assuming it's a structured object or array)
  const parsedSyllabus = syllabus ? 
    (typeof syllabus === 'string' ? JSON.parse(syllabus) : syllabus) 
    : null;
    
  // Mock syllabus data for demo
  const mockSyllabus = {
    'Semester 1': [
      'Introduction to Computer Science',
      'Mathematics for Computer Science',
      'Digital Logic Design',
      'Programming Fundamentals',
      'Technical Communication'
    ],
    'Semester 2': [
      'Data Structures',
      'Computer Organization',
      'Object Oriented Programming',
      'Discrete Mathematics',
      'Economics for Engineers'
    ]
  };
  
  const displaySyllabus = parsedSyllabus || mockSyllabus;
  
  // Format admission requirements
  const requirements = admission_requirements || eligibility_criteria || (
    // Mock requirements for demo
    [
      'Minimum 60% aggregate in 10+2 or equivalent examination',
      'Mathematics as a compulsory subject in 10+2',
      'Qualify in entrance examination',
      'Attend counseling session'
    ]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Breadcrumb */}
      <div className="mb-6">
        <Link 
          to="/courses" 
          className="inline-flex items-center text-sm text-primary-600 hover:text-primary-700"
        >
          <FiArrowLeft className="mr-1" /> Back to Courses
        </Link>
      </div>
      
      {/* Course header */}
      <div className="mb-8">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between">
            <div className="mb-4 md:mb-0">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">{course_name}</h1>
              
              {college && (
                <Link 
                  to={`/colleges/${college_id}`}
                  className="text-xl font-medium text-primary-600 hover:text-primary-700 mb-2 block"
                >
                  {college.institute_name}
                </Link>
              )}
              
              <div className="flex flex-wrap items-center mb-4">
                {category && (
                  <span className="badge-blue mr-2 mb-2">{category}</span>
                )}
                
                {sub_category && category !== sub_category && (
                  <span className="badge-gray mr-2 mb-2">{sub_category}</span>
                )}
                
                {admission_type && (
                  <span className={`badge-${admission_type === 'Entrance-based' ? 'purple' : 'green'} mr-2 mb-2`}>
                    {admission_type}
                  </span>
                )}
              </div>
            </div>
            
            <div className="flex flex-col items-start md:items-end">
              {Deadline && (
                <div className="text-right mb-2">
                  <div className="text-gray-700">
                    <span className="font-medium">Application Deadline:</span> {formattedDeadline}
                  </div>
                  {timeRemaining && (
                    <div className={`text-sm ${
                      timeRemaining.includes('passed') ? 'text-red-600' : 'text-green-600'
                    }`}>
                      {timeRemaining}
                    </div>
                  )}
                </div>
              )}
              
              {courseLink && (
                <a
                  href={courseLink.startsWith('http') ? courseLink : `https://${courseLink}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                >
                  Apply Now <FiExternalLink className="ml-1" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
      
      {/* Course details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main content */}
        <div className="lg:col-span-2">
          {/* Tabs navigation */}
          <div className="border-b border-gray-200 mb-6">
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
                onClick={() => setActiveTab('syllabus')}
                className={`
                  py-4 px-1 border-b-2 font-medium text-sm
                  ${activeTab === 'syllabus'
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}
                `}
              >
                Syllabus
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
                Admission
              </button>
            </nav>
          </div>
          
          {/* Tab content */}
          <div>
            {/* Overview tab */}
            {activeTab === 'overview' && (
              <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Course Overview</h2>
                <div className="prose max-w-none">
                  {description ? (
                    <p className="text-gray-700">{description}</p>
                  ) : (
                    <p className="text-gray-500">No detailed description available for this course.</p>
                  )}
                </div>
                
                {/* Career prospects and other content can go here */}
              </div>
            )}
            
            {/* Syllabus tab */}
            {activeTab === 'syllabus' && (
              <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Course Syllabus</h2>
                
                {displaySyllabus ? (
                  <div className="space-y-6">
                    {Object.entries(displaySyllabus).map(([semester, subjects]) => (
                      <div key={semester} className="border-b border-gray-200 pb-4 mb-4 last:border-0 last:pb-0 last:mb-0">
                        <h3 className="text-lg font-medium text-gray-900 mb-3">{semester}</h3>
                        <ul className="list-disc list-inside space-y-1 text-gray-700">
                          {subjects.map((subject, index) => (
                            <li key={index}>{subject}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500">No syllabus information available for this course.</p>
                )}
              </div>
            )}
            
            {/* Admission tab */}
            {activeTab === 'admission' && (
              <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Admission Requirements</h2>
                
                <div className="space-y-4 mb-6">
                  <AdmissionCriteriaCard 
                    title="Eligibility Criteria" 
                    criteria={requirements}
                    initiallyExpanded={true}
                  />
                  
                  {Deadline && (
                    <AdmissionCriteriaCard 
                      title="Important Dates" 
                      criteria={{
                        "Application Deadline": formattedDeadline,
                        "Result Declaration": "To be announced",
                        "Commencement of Classes": "To be announced"
                      }}
                    />
                  )}
                </div>
                
                {courseLink && (
                  <div className="mt-6 text-center">
                    <a
                      href={courseLink.startsWith('http') ? courseLink : `https://${courseLink}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                    >
                      Apply for this Course <FiExternalLink className="ml-1" />
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        
        {/* Sidebar */}
        <div className="lg:col-span-1 space-y-6">
          {/* Course details card */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Course Details</h2>
            
            <div className="space-y-4">
              {Duration && (
                <div className="flex items-start">
                  <FiClock className="mt-1 mr-3 text-primary-600" />
                  <div>
                    <h3 className="text-sm font-medium text-gray-900">Duration</h3>
                    <p className="text-gray-700">{Duration}</p>
                  </div>
                </div>
              )}
              
              {Fee && (
                <div className="flex items-start">
                  <FiDollarSign className="mt-1 mr-3 text-primary-600" />
                  <div>
                    <h3 className="text-sm font-medium text-gray-900">Course Fee</h3>
                    <p className="text-gray-700">{Fee}</p>
                  </div>
                </div>
              )}
              
              {Seats && (
                <div className="flex items-start">
                  <FiUsers className="mt-1 mr-3 text-primary-600" />
                  <div>
                    <h3 className="text-sm font-medium text-gray-900">Total Seats</h3>
                    <p className="text-gray-700">{Seats}</p>
                  </div>
                </div>
              )}
              
              {admission_type && (
                <div className="flex items-start">
                  <FiBook className="mt-1 mr-3 text-primary-600" />
                  <div>
                    <h3 className="text-sm font-medium text-gray-900">Admission Type</h3>
                    <p className="text-gray-700">{admission_type}</p>
                  </div>
                </div>
              )}
              
              {Deadline && (
                <div className="flex items-start">
                  <FiCalendar className="mt-1 mr-3 text-primary-600" />
                  <div>
                    <h3 className="text-sm font-medium text-gray-900">Application Deadline</h3>
                    <p className="text-gray-700">{formattedDeadline}</p>
                    {timeRemaining && (
                      <p className={`text-sm ${
                        timeRemaining.includes('passed') ? 'text-red-600' : 'text-green-600'
                      }`}>
                        {timeRemaining}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
          
          {/* College info card */}
          {college && (
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4">Offered By</h2>
              
              <div className="mb-4">
                <Link 
                  to={`/colleges/${college_id}`}
                  className="text-lg font-medium text-primary-600 hover:text-primary-700"
                >
                  {college.institute_name}
                </Link>
                
                {college.location && (
                  <p className="text-gray-700 flex items-center mt-1">
                    <FiMapPin className="mr-1" size={14} />
                    {college.location}{college.state ? `, ${college.state}` : ''}
                  </p>
                )}
                
                {college.affiliation && (
                  <p className="mt-2">
                    <span className="badge-blue">{college.affiliation}</span>
                  </p>
                )}
              </div>
              
              <Link
                to={`/colleges/${college_id}`}
                className="text-primary-600 hover:text-primary-700 font-medium flex items-center"
              >
                View College Details
                <FiArrowLeft className="ml-1 transform rotate-180" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CourseDetailPage; 