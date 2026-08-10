import { Link } from 'react-router-dom';
import { FiClock, FiCalendar, FiDollarSign, FiUsers, FiExternalLink } from 'react-icons/fi';
import { format, isValid, parseISO } from 'date-fns';

const CourseCard = ({ course, showCollegeLink = false, college }) => {
  // Get properties, handling both new MongoDB format and legacy format
  const course_id = course.course_id || course._id;
  const college_id = course.college_id;
  
  // Handle different property naming conventions
  const course_name = course.course_name || course.name;
  const category = course.category;
  const sub_category = course.sub_category;
  const deadline = course.Deadline || course.deadline;
  const courseLink = course.Link || course.external_link;
  const fee = course.Fee || course.fees;
  const duration = course.Duration || course.duration;
  const seats = course.Seats || course.seats;
  const admission_type = course.admission_type;
  
  // Try to get college name from either course object or passed college object
  const college_name = course.college_name || (college && college.institute_name);

  // Format deadline date if it's valid
  const formattedDeadline = deadline && isValid(parseISO(deadline))
    ? format(parseISO(deadline), 'MMM dd, yyyy')
    : deadline || 'Not specified';

  // Time left until deadline
  const getTimeRemaining = () => {
    if (!deadline || !isValid(parseISO(deadline))) return null;
    
    const deadlineDate = parseISO(deadline);
    const now = new Date();
    
    if (deadlineDate < now) return 'Expired';
    
    const daysRemaining = Math.ceil((deadlineDate - now) / (1000 * 60 * 60 * 24));
    
    if (daysRemaining <= 7) return `${daysRemaining} day${daysRemaining !== 1 ? 's' : ''} left`;
    if (daysRemaining <= 30) return `${Math.ceil(daysRemaining / 7)} week${Math.ceil(daysRemaining / 7) !== 1 ? 's' : ''} left`;
    return `${Math.ceil(daysRemaining / 30)} month${Math.ceil(daysRemaining / 30) !== 1 ? 's' : ''} left`;
  };

  const timeRemaining = getTimeRemaining();

  // Determine deadline status for badge color
  const getDeadlineStatus = () => {
    if (!deadline || !isValid(parseISO(deadline))) return 'gray';
    
    const deadlineDate = parseISO(deadline);
    const now = new Date();
    
    if (deadlineDate < now) return 'red';
    
    const daysRemaining = Math.ceil((deadlineDate - now) / (1000 * 60 * 60 * 24));
    
    if (daysRemaining <= 7) return 'yellow';
    if (daysRemaining <= 30) return 'blue';
    return 'green';
  };

  const deadlineStatus = getDeadlineStatus();

  return (
    <div className="card hover:shadow-lg transition-shadow duration-300">
      <div className="p-5">
        <div className="flex justify-between items-start mb-3">
          <h3 className="text-lg font-semibold text-gray-900">{course_name}</h3>
          
          {admission_type && (
            <span className={`badge-${admission_type === 'Entrance-based' ? 'blue' : 'purple'}`}>
              {admission_type}
            </span>
          )}
        </div>
        
        {showCollegeLink && college_id && college_name && (
          <Link 
            to={`/colleges/${college_id}`}
            className="block text-primary-600 hover:text-primary-700 font-medium mb-3"
          >
            {college_name}
          </Link>
        )}
        
        <div className="space-y-2 mb-4">
          {category && (
            <div className="flex items-center text-sm">
              <span className="bg-gray-100 text-gray-800 rounded-full px-2 py-1 text-xs">
                {category}
              </span>
              {sub_category && category !== sub_category && (
                <span className="bg-gray-100 text-gray-800 rounded-full px-2 py-1 text-xs ml-2">
                  {sub_category}
                </span>
              )}
            </div>
          )}
          
          {duration && (
            <div className="flex items-center text-sm text-gray-600">
              <FiClock className="mr-1" />
              <span>{duration}</span>
            </div>
          )}
          
          {fee && (
            <div className="flex items-center text-sm text-gray-600">
              <FiDollarSign className="mr-1" />
              <span>{fee}</span>
            </div>
          )}
          
          {seats && (
            <div className="flex items-center text-sm text-gray-600">
              <FiUsers className="mr-1" />
              <span>{seats} Seats</span>
            </div>
          )}
          
          {deadline && (
            <div className="flex items-center text-sm text-gray-600">
              <FiCalendar className="mr-1" />
              <span>Deadline: {formattedDeadline}</span>
            </div>
          )}
        </div>
        
        <div className="flex items-center justify-between">
          <Link
            to={`/courses/${course_id}`}
            className="text-primary-600 hover:text-primary-700 text-sm font-medium"
          >
            View Details
          </Link>
          
          {timeRemaining && (
            <span className={`badge-${deadlineStatus}`}>
              {timeRemaining}
            </span>
          )}
        </div>
        
        {courseLink && (
          <div className="mt-3 text-right">
            <a
              href={courseLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded text-white bg-primary-600 hover:bg-primary-700"
            >
              Apply Now <FiExternalLink className="ml-1" />
            </a>
          </div>
        )}
      </div>
    </div>
  );
};

export default CourseCard; 