import { Link } from 'react-router-dom';
import { FiGithub, FiMail, FiGlobe, FiHeart } from 'react-icons/fi';

const Footer = () => {
  return (
    <footer className="bg-white border-t">
      <div className="max-w-7xl mx-auto py-12 px-4 overflow-hidden sm:px-6 lg:px-8">
        <nav className="flex flex-wrap justify-center -mx-5 -my-2">
          <div className="px-5 py-2">
            <Link to="/" className="text-base text-gray-500 hover:text-gray-900">
              Home
            </Link>
          </div>
          <div className="px-5 py-2">
            <Link to="/colleges" className="text-base text-gray-500 hover:text-gray-900">
              Colleges
            </Link>
          </div>
          <div className="px-5 py-2">
            <Link to="/courses" className="text-base text-gray-500 hover:text-gray-900">
              Courses
            </Link>
          </div>
          <div className="px-5 py-2">
            <Link to="/announcements" className="text-base text-gray-500 hover:text-gray-900">
              Announcements
            </Link>
          </div>
          <div className="px-5 py-2">
            <Link to="/about" className="text-base text-gray-500 hover:text-gray-900">
              About
            </Link>
          </div>
          <div className="px-5 py-2">
            <Link to="/contact" className="text-base text-gray-500 hover:text-gray-900">
              Contact
            </Link>
          </div>
        </nav>
        <div className="mt-8 flex justify-center space-x-6">
          <a href="https://github.com/yourusername/adminexus" className="text-gray-400 hover:text-gray-500">
            <span className="sr-only">GitHub</span>
            <FiGithub className="h-6 w-6" />
          </a>
          <a href="mailto:contact@adminexus.example.com" className="text-gray-400 hover:text-gray-500">
            <span className="sr-only">Email</span>
            <FiMail className="h-6 w-6" />
          </a>
          <a href="https://adminexus.example.com" className="text-gray-400 hover:text-gray-500">
            <span className="sr-only">Website</span>
            <FiGlobe className="h-6 w-6" />
          </a>
        </div>
        <p className="mt-8 text-center text-base text-gray-500">
          <span className="flex items-center justify-center">
            Made with <FiHeart className="mx-1 text-red-500" /> by AdmiNexus Team
          </span>
          <span className="block mt-1">&copy; {new Date().getFullYear()} AdmiNexus. All rights reserved.</span>
        </p>
      </div>
    </footer>
  );
};

export default Footer; 