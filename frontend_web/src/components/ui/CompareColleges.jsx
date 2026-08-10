import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiExternalLink, FiCheckCircle, FiXCircle, FiMapPin, FiCalendar, FiAward } from 'react-icons/fi';

const CompareColleges = ({ colleges = [] }) => {
  const [expandedSections, setExpandedSections] = useState({
    overview: true,
    rankings: true,
    fees: true,
    campus: true,
    admission: true,
  });
  
  // Toggle section expansion
  const toggleSection = (section) => {
    setExpandedSections({
      ...expandedSections,
      [section]: !expandedSections[section],
    });
  };
  
  // Render yes/no indicator
  const renderYesNo = (value) => {
    if (value === true || value === 'Yes' || value === 'yes' || value === 'Y' || value === 'y') {
      return <FiCheckCircle className="text-green-500" />;
    }
    if (value === false || value === 'No' || value === 'no' || value === 'N' || value === 'n') {
      return <FiXCircle className="text-red-500" />;
    }
    return value || '-';
  };
  
  // College comparison criteria
  const comparisonSections = [
    {
      id: 'overview',
      title: 'College Overview',
      criteria: [
        { id: 'institute_name', label: 'College Name', render: (college) => (
          <div>
            <Link 
              to={`/colleges/${college._id}`} 
              className="font-medium text-primary-600 hover:text-primary-700"
            >
              {college.institute_name}
            </Link>
          </div>
        )},
        { id: 'location', label: 'Location', render: (college) => (
          <div className="flex items-center">
            {college.location && (
              <>
                <FiMapPin className="mr-1 text-gray-500" size={14} />
                <span>{college.location}{college.state ? `, ${college.state}` : ''}</span>
              </>
            )}
          </div>
        )},
        { id: 'established', label: 'Established', render: (college) => (
          <div className="flex items-center">
            {college.established && (
              <>
                <FiCalendar className="mr-1 text-gray-500" size={14} />
                <span>{college.established}</span>
              </>
            )}
          </div>
        )},
        { id: 'affiliation', label: 'Affiliation'},
        { id: 'website', label: 'Website', render: (college) => (
          college.website ? (
            <a 
              href={college.website.startsWith('http') ? college.website : `https://${college.website}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary-600 hover:text-primary-700 flex items-center"
            >
              Visit <FiExternalLink className="ml-1" size={14} />
            </a>
          ) : '-'
        )},
        { id: 'accreditation', label: 'Accreditation' },
      ],
    },
    {
      id: 'rankings',
      title: 'Rankings & Recognition',
      criteria: [
        { id: 'ranking', label: 'National Ranking', render: (college) => (
          <div className="flex items-center">
            {college.ranking && (
              <>
                <FiAward className="mr-1 text-primary-600" size={14} />
                <span>#{college.ranking}</span>
              </>
            )}
          </div>
        )},
        { id: 'nirf_ranking', label: 'NIRF Ranking' },
        { id: 'awards', label: 'Notable Awards' },
      ],
    },
    {
      id: 'fees',
      title: 'Fees & Financial',
      criteria: [
        { id: 'annual_fees', label: 'Annual Tuition Fees' },
        { id: 'scholarship_available', label: 'Scholarship Available', render: (college) => renderYesNo(college.scholarship_available) },
        { id: 'avg_placement_package', label: 'Avg. Placement Package' },
      ],
    },
    {
      id: 'campus',
      title: 'Campus & Facilities',
      criteria: [
        { id: 'campus_size', label: 'Campus Size' },
        { id: 'hostel_available', label: 'Hostel Available', render: (college) => renderYesNo(college.hostel_available) },
        { id: 'library', label: 'Library', render: (college) => renderYesNo(college.library) },
        { id: 'sports_facility', label: 'Sports Facility', render: (college) => renderYesNo(college.sports_facility) },
        { id: 'computer_labs', label: 'Computer Labs', render: (college) => renderYesNo(college.computer_labs) },
        { id: 'wifi_campus', label: 'WiFi Campus', render: (college) => renderYesNo(college.wifi_campus) },
      ],
    },
    {
      id: 'admission',
      title: 'Admission Information',
      criteria: [
        { id: 'student_faculty_ratio', label: 'Student-Faculty Ratio' },
        { id: 'acceptance_rate', label: 'Acceptance Rate' },
        { id: 'admission_process', label: 'Admission Process' },
        { id: 'entrance_exams', label: 'Entrance Exams' },
      ],
    },
  ];
  
  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden">
      {comparisonSections.map((section) => (
        <div key={section.id} className="border-b border-gray-200 last:border-b-0">
          {/* Section header */}
          <button
            className="w-full px-6 py-4 text-left bg-gray-50 hover:bg-gray-100 transition-colors duration-150 flex justify-between items-center"
            onClick={() => toggleSection(section.id)}
          >
            <h3 className="text-lg font-medium text-gray-900">{section.title}</h3>
            <span className="transform transition-transform duration-200">
              {expandedSections[section.id] ? (
                <svg className="h-5 w-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                </svg>
              ) : (
                <svg className="h-5 w-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              )}
            </span>
          </button>
          
          {/* Section content */}
          {expandedSections[section.id] && (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <tbody>
                  {section.criteria.map((criterion) => (
                    <tr key={criterion.id} className="border-b border-gray-100 last:border-b-0">
                      <td className="px-6 py-4 whitespace-nowrap bg-gray-50 text-sm font-medium text-gray-900 w-1/5">
                        {criterion.label}
                      </td>
                      
                      {colleges.map((college) => (
                        <td key={`${college._id}-${criterion.id}`} className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                          {criterion.render ? criterion.render(college) : college[criterion.id] || '-'}
                        </td>
                      ))}
                      
                      {/* Empty columns for fewer than 4 colleges */}
                      {Array.from({ length: 4 - colleges.length }).map((_, index) => (
                        <td key={`empty-${index}`} className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">
                          -
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default CompareColleges; 