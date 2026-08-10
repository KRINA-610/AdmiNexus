import React from 'react';
import { FiFilter, FiX, FiChevronDown, FiChevronUp } from 'react-icons/fi';

const CourseFilters = ({
  filters,
  setFilters,
  availableFilters,
  onApplyFilters,
  onResetFilters,
  loading = false
}) => {
  const [isOpen, setIsOpen] = React.useState(false);
  
  // State to track expanded filter sections on mobile
  const [expandedSections, setExpandedSections] = React.useState({
    categories: false,
    admissionType: false,
    fees: false,
    duration: false
  });

  // Toggle section expansion for mobile view
  const toggleSection = (section) => {
    setExpandedSections({
      ...expandedSections,
      [section]: !expandedSections[section]
    });
  };
  
  // Handle checkbox change
  const handleCheckboxChange = (filterType, value) => {
    const currentValues = filters[filterType] || [];
    
    // Toggle the value
    const newValues = currentValues.includes(value)
      ? currentValues.filter(v => v !== value)
      : [...currentValues, value];
    
    setFilters({
      ...filters,
      [filterType]: newValues
    });
  };
  
  // Handle range filter change (for fees, etc.)
  const handleRangeChange = (filterType, min, max) => {
    setFilters({
      ...filters,
      [filterType]: { min, max }
    });
  };

  // Generate filter items 
  const renderCheckboxFilter = (filterType, options, label) => {
    const selectedValues = filters[filterType] || [];
    
    return (
      <div className="mb-4">
        <div 
          className="flex justify-between items-center cursor-pointer mb-2"
          onClick={() => toggleSection(filterType)}
        >
          <h3 className="font-medium text-gray-800">{label}</h3>
          <span className="md:hidden">
            {expandedSections[filterType] ? <FiChevronUp /> : <FiChevronDown />}
          </span>
        </div>
        
        <div className={`space-y-2 ${!expandedSections[filterType] && 'hidden md:block'}`}>
          {options.map(option => (
            <div key={option.value} className="flex items-center">
              <input
                type="checkbox"
                id={`${filterType}-${option.value}`}
                checked={selectedValues.includes(option.value)}
                onChange={() => handleCheckboxChange(filterType, option.value)}
                className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                disabled={loading}
              />
              <label 
                htmlFor={`${filterType}-${option.value}`}
                className="ml-2 text-sm text-gray-700"
              >
                {option.label} {option.count !== undefined && <span className="text-gray-500">({option.count})</span>}
              </label>
            </div>
          ))}
        </div>
      </div>
    );
  };

  // Render range filter (for fees, etc.)
  const renderRangeFilter = (filterType, options, label) => {
    const currentRange = filters[filterType] || { min: '', max: '' };
    
    return (
      <div className="mb-4">
        <div 
          className="flex justify-between items-center cursor-pointer mb-2"
          onClick={() => toggleSection(filterType)}
        >
          <h3 className="font-medium text-gray-800">{label}</h3>
          <span className="md:hidden">
            {expandedSections[filterType] ? <FiChevronUp /> : <FiChevronDown />}
          </span>
        </div>
        
        <div className={`space-y-3 ${!expandedSections[filterType] && 'hidden md:block'}`}>
          <div className="flex space-x-2">
            <input
              type="number"
              placeholder="Min"
              value={currentRange.min}
              onChange={(e) => handleRangeChange(filterType, e.target.value, currentRange.max)}
              className="px-2 py-1 border border-gray-300 rounded text-sm w-full"
              disabled={loading}
            />
            <span className="text-gray-500">-</span>
            <input
              type="number"
              placeholder="Max"
              value={currentRange.max}
              onChange={(e) => handleRangeChange(filterType, currentRange.min, e.target.value)}
              className="px-2 py-1 border border-gray-300 rounded text-sm w-full"
              disabled={loading}
            />
          </div>
          
          {options && options.length > 0 && (
            <div className="space-y-2 mt-2">
              {options.map(range => (
                <button
                  key={`${range.min}-${range.max}`}
                  onClick={() => handleRangeChange(filterType, range.min, range.max)}
                  className="text-sm text-gray-700 hover:text-primary-600 block"
                  disabled={loading}
                >
                  {range.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      {/* Mobile filter toggle */}
      <div className="p-4 border-b md:hidden">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center justify-between w-full"
        >
          <span className="text-sm font-medium text-gray-900">Filters</span>
          <FiFilter className="h-5 w-5 text-gray-500" />
        </button>
      </div>
      
      {/* Filter content */}
      <div className={`${!isOpen && 'hidden'} md:block p-4`}>
        <div className="md:hidden mb-4 flex justify-between items-center">
          <h2 className="text-lg font-medium text-gray-900">Filters</h2>
          <button
            onClick={() => setIsOpen(false)}
            className="p-1 text-gray-500 hover:text-gray-700"
          >
            <FiX className="h-5 w-5" />
          </button>
        </div>
        
        {/* Categories */}
        {availableFilters.categories && availableFilters.categories.length > 0 && (
          renderCheckboxFilter('categories', availableFilters.categories, 'Categories')
        )}
        
        {/* Admission Type */}
        {availableFilters.admissionTypes && availableFilters.admissionTypes.length > 0 && (
          renderCheckboxFilter('admissionType', availableFilters.admissionTypes, 'Admission Type')
        )}
        
        {/* Fees */}
        {renderRangeFilter('fees', availableFilters.feeRanges, 'Course Fee')}
        
        {/* Duration */}
        {availableFilters.durations && availableFilters.durations.length > 0 && (
          renderCheckboxFilter('duration', availableFilters.durations, 'Duration')
        )}
        
        {/* Filter actions */}
        <div className="flex space-x-2 mt-6">
          <button
            onClick={onApplyFilters}
            className="px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 flex-1"
            disabled={loading}
          >
            Apply Filters
          </button>
          
          <button
            onClick={onResetFilters}
            className="px-4 py-2 border border-gray-300 text-gray-700 text-sm font-medium rounded hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
            disabled={loading}
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
};

export default CourseFilters; 