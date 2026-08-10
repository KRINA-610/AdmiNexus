import React from 'react';
import { FiX, FiPlus } from 'react-icons/fi';
import { Link } from 'react-router-dom';

const CompareColleges = ({ colleges, onRemoveCollege, onAddCollege, maxColleges = 3 }) => {
  // Define the attributes to compare
  const attributesToCompare = [
    { key: 'institute_name', label: 'College Name' },
    { key: 'affiliation', label: 'Affiliation' },
    { key: 'location', label: 'Location' },
    { key: 'established', label: 'Established' },
    { key: 'ranking', label: 'Ranking' },
    { key: 'campus_size', label: 'Campus Size' },
    { key: 'website', label: 'Website', isLink: true },
    { key: 'nirf_ranking', label: 'NIRF Ranking' },
    { key: 'accreditation', label: 'Accreditation' },
  ];

  const renderCellContent = (college, attribute) => {
    if (!college) return null;
    
    const value = college[attribute.key];
    
    if (value === undefined || value === null) {
      return <span className="text-gray-400">Not available</span>;
    }
    
    if (attribute.isLink && value) {
      return (
        <a 
          href={value.startsWith('http') ? value : `https://${value}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary-600 hover:underline"
        >
          {value}
        </a>
      );
    }
    
    return value;
  };

  // Calculate available slots
  const emptySlots = Math.max(0, maxColleges - colleges.length);

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      {/* Header */}
      <div className="grid grid-cols-1 divide-y divide-gray-200 lg:divide-y-0 lg:divide-x lg:grid-cols-4">
        <div className="bg-gray-50 px-6 py-3">
          <h3 className="text-lg font-medium text-gray-900">Attributes</h3>
        </div>
        
        {colleges.map((college, index) => (
          <div key={index} className="relative bg-gray-50 px-6 py-3">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-medium text-gray-900 truncate">
                {college.institute_name}
              </h3>
              <button
                onClick={() => onRemoveCollege(college.college_id)}
                className="p-1 text-gray-500 hover:text-gray-700 transition-colors"
                aria-label="Remove college"
              >
                <FiX />
              </button>
            </div>
          </div>
        ))}
        
        {emptySlots > 0 && (
          <div 
            className="px-6 py-3 bg-gray-50 flex items-center justify-center cursor-pointer hover:bg-gray-100 transition-colors"
            onClick={onAddCollege}
          >
            <div className="flex flex-col items-center text-gray-500">
              <FiPlus className="h-6 w-6 mb-1" />
              <span>Add College</span>
            </div>
          </div>
        )}
      </div>
      
      {/* Table body */}
      <div className="divide-y divide-gray-200">
        {attributesToCompare.map((attribute) => (
          <div 
            key={attribute.key}
            className="grid grid-cols-1 divide-y divide-gray-200 lg:divide-y-0 lg:divide-x lg:grid-cols-4"
          >
            <div className="px-6 py-4 bg-gray-50">
              <span className="font-medium text-gray-800">{attribute.label}</span>
            </div>
            
            {colleges.map((college, index) => (
              <div key={`${attribute.key}-${index}`} className="px-6 py-4">
                {renderCellContent(college, attribute)}
              </div>
            ))}
            
            {emptySlots > 0 && (
              <div className="px-6 py-4 col-span-1">
              </div>
            )}
          </div>
        ))}
        
        {/* Buttons row */}
        <div className="grid grid-cols-1 divide-y divide-gray-200 lg:divide-y-0 lg:divide-x lg:grid-cols-4">
          <div className="px-6 py-4 bg-gray-50">
            <span className="font-medium text-gray-800">View Details</span>
          </div>
          
          {colleges.map((college, index) => (
            <div key={`details-${index}`} className="px-6 py-4">
              <Link
                to={`/colleges/${college.college_id}`}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
              >
                View College
              </Link>
            </div>
          ))}
          
          {emptySlots > 0 && (
            <div className="px-6 py-4">
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CompareColleges; 