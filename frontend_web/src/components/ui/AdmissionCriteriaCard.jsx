import React from 'react';
import { FiChevronDown, FiChevronUp } from 'react-icons/fi';

const AdmissionCriteriaCard = ({ title, criteria, initiallyExpanded = false }) => {
  const [isExpanded, setIsExpanded] = React.useState(initiallyExpanded);
  
  // Function to format criteria content for display
  const formatCriteria = (content) => {
    if (Array.isArray(content)) {
      return (
        <ul className="list-disc list-inside">
          {content.map((item, index) => (
            <li key={index} className="my-1">{item}</li>
          ))}
        </ul>
      );
    } else if (typeof content === 'object' && content !== null) {
      return (
        <div className="space-y-3">
          {Object.entries(content).map(([key, value]) => (
            <div key={key}>
              <h4 className="font-medium text-gray-800">{key}</h4>
              {formatCriteria(value)}
            </div>
          ))}
        </div>
      );
    } else {
      return <p className="text-gray-700">{String(content)}</p>;
    }
  };

  return (
    <div className="border rounded-lg shadow-sm bg-white overflow-hidden">
      <div
        className="flex justify-between items-center p-4 cursor-pointer bg-gray-50"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <h3 className="text-md font-medium text-gray-900">{title}</h3>
        <span className="text-gray-500">
          {isExpanded ? <FiChevronUp /> : <FiChevronDown />}
        </span>
      </div>
      
      {isExpanded && (
        <div className="p-4 border-t">
          {formatCriteria(criteria)}
        </div>
      )}
    </div>
  );
};

export default AdmissionCriteriaCard; 