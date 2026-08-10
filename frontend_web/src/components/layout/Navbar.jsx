import { useState, useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { FiMenu, FiX, FiUser, FiSearch } from 'react-icons/fi';

const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  // Close mobile menu when route changes
  useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname]);

  // Add scroll event listener to apply shadow on scroll
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 10) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };

    window.addEventListener('scroll', handleScroll);
    
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  return (
    <header 
      className={`bg-white fixed w-full top-0 z-50 transition-shadow duration-300 ${
        scrolled ? 'shadow-md' : ''
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex-shrink-0">
            <Link to="/" className="flex items-center">
              <span className="text-xl font-bold text-primary-600">AdmiNexus</span>
            </Link>
          </div>
          
          {/* Desktop Navigation */}
          <nav className="hidden md:flex space-x-8">
            <NavLink 
              to="/colleges" 
              className={({ isActive }) => 
                `text-sm font-medium px-2 py-1 rounded-md transition-colors duration-200 ${
                  isActive 
                    ? 'text-primary-600' 
                    : 'text-gray-700 hover:text-primary-500'
                }`
              }
            >
              Colleges
            </NavLink>
            
            <NavLink 
              to="/courses" 
              className={({ isActive }) => 
                `text-sm font-medium px-2 py-1 rounded-md transition-colors duration-200 ${
                  isActive 
                    ? 'text-primary-600' 
                    : 'text-gray-700 hover:text-primary-500'
                }`
              }
            >
              Courses
            </NavLink>
            
            <NavLink 
              to="/compare-colleges" 
              className={({ isActive }) => 
                `text-sm font-medium px-2 py-1 rounded-md transition-colors duration-200 ${
                  isActive 
                    ? 'text-primary-600' 
                    : 'text-gray-700 hover:text-primary-500'
                }`
              }
            >
              Compare
            </NavLink>
          </nav>
          
          {/* Right-side actions */}
          <div className="hidden md:flex items-center space-x-4">
            <Link 
              to="/login" 
              className="text-sm font-medium text-gray-700 hover:text-primary-500"
            >
              Log in
            </Link>
            
            <Link 
              to="/register" 
              className="ml-3 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
            >
              Sign up
            </Link>
          </div>
          
          {/* Mobile menu button */}
          <div className="md:hidden">
            <button 
              type="button" 
              onClick={toggleMenu}
              className="p-2 rounded-md text-gray-700 hover:text-primary-500 hover:bg-gray-100 focus:outline-none"
            >
              {isMenuOpen ? (
                <FiX className="h-6 w-6" aria-hidden="true" />
              ) : (
                <FiMenu className="h-6 w-6" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>
      
      {/* Mobile menu */}
      <div className={`md:hidden ${isMenuOpen ? 'block' : 'hidden'}`}>
        <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3 bg-white border-t border-gray-200">
          <NavLink 
            to="/colleges" 
            className={({ isActive }) => 
              `block px-3 py-2 rounded-md text-base font-medium ${
                isActive 
                  ? 'bg-primary-50 text-primary-600' 
                  : 'text-gray-700 hover:bg-gray-50 hover:text-primary-500'
              }`
            }
          >
            Colleges
          </NavLink>
          
          <NavLink 
            to="/courses" 
            className={({ isActive }) => 
              `block px-3 py-2 rounded-md text-base font-medium ${
                isActive 
                  ? 'bg-primary-50 text-primary-600' 
                  : 'text-gray-700 hover:bg-gray-50 hover:text-primary-500'
              }`
            }
          >
            Courses
          </NavLink>
          
          <NavLink 
            to="/compare-colleges" 
            className={({ isActive }) => 
              `block px-3 py-2 rounded-md text-base font-medium ${
                isActive 
                  ? 'bg-primary-50 text-primary-600' 
                  : 'text-gray-700 hover:bg-gray-50 hover:text-primary-500'
              }`
            }
          >
            Compare Colleges
          </NavLink>
        </div>
        
        <div className="pt-4 pb-3 border-t border-gray-200">
          <div className="flex items-center px-5">
            <Link 
              to="/login" 
              className="block w-full px-3 py-2 rounded-md text-base font-medium text-center text-gray-700 hover:bg-gray-50 hover:text-primary-500"
            >
              Log in
            </Link>
            
            <Link 
              to="/register" 
              className="block w-full px-3 py-2 rounded-md text-base font-medium text-center text-white bg-primary-600 hover:bg-primary-700"
            >
              Sign up
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar; 