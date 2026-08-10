import { Link } from 'react-router-dom';
import { FiMapPin, FiExternalLink } from 'react-icons/fi';

const CollegeCard = ({ college }) => {
  // Get properties, handling both new MongoDB format and legacy format
  const id = college.college_id || college._id;
  const institute_name = college.institute_name || college.name;
  const location = college.location || college.city;
  const affiliation = college.affiliation;
  const description = college.description || college.about;
  const website = college.website || college.url;
  const imageUrl = college.imageUrl || college.image_url;
  const rating = college.rating || college.ranking;

  // Generate a fallback image based on the college name
  const fallbackImageUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(
    institute_name
  )}&background=1a5fe3&color=fff&size=150`;

  // Determine image URL, potentially from a real image if available
  const displayImageUrl = imageUrl || fallbackImageUrl;

  // Truncate description if too long
  const truncatedDescription = description?.length > 120
    ? `${description.substring(0, 120)}...`
    : description || 'No description available';

  return (
    <div className="card hover:shadow-lg transition-shadow duration-300">
      <Link to={`/colleges/${id}`} className="block">
        <div className="aspect-w-16 aspect-h-9 bg-gray-200">
          <img
            src={displayImageUrl}
            alt={institute_name}
            className="w-full h-48 object-cover"
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = fallbackImageUrl;
            }}
          />
        </div>
        <div className="p-5">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">{institute_name}</h3>
          
          {location && (
            <div className="flex items-center text-sm text-gray-600 mb-2">
              <FiMapPin className="mr-1" />
              <span>{location}</span>
            </div>
          )}
          
          {affiliation && (
            <div className="mb-3">
              <span className="badge-blue">{affiliation}</span>
            </div>
          )}
          
          <p className="text-sm text-gray-600 mb-4">{truncatedDescription}</p>
          
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500">
              {rating ? `Rating: ${rating}/5` : `ID: ${id.substring(0, 8)}`}
            </span>
            
            {website && (
              <a 
                href={website} 
                target="_blank" 
                rel="noopener noreferrer" 
                className="text-primary-600 text-sm flex items-center hover:text-primary-700"
                onClick={(e) => e.stopPropagation()}
              >
                Visit Website <FiExternalLink className="ml-1" />
              </a>
            )}
          </div>
        </div>
      </Link>
    </div>
  );
};

export default CollegeCard; 