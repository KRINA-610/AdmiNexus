import React from 'react';
import CourseCard from './ui/CourseCard';
import { motion } from 'framer-motion';

const CourseGrid = ({ 
  courses, 
  colleges = null, 
  loading = false,
  emptyMessage = "No courses found",
  showCollegeLink = false 
}) => {
  // Map college data by ID for easy lookup if colleges are provided
  const collegeMap = React.useMemo(() => {
    if (!colleges) return null;
    return colleges.reduce((map, college) => {
      map[college.college_id] = college;
      return map;
    }, {});
  }, [colleges]);

  // Animation variants for the grid container
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };
  
  // Animation variants for individual cards
  const cardVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { 
      y: 0, 
      opacity: 1,
      transition: { duration: 0.3 }
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[...Array(6)].map((_, index) => (
          <div 
            key={index} 
            className="h-64 bg-gray-100 animate-pulse rounded-lg"
          />
        ))}
      </div>
    );
  }

  if (!courses || courses.length === 0) {
    return (
      <div className="text-center py-10">
        <p className="text-gray-500">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <motion.div 
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {courses.map((course) => (
        <motion.div 
          key={course.course_id}
          variants={cardVariants}
        >
          <CourseCard 
            course={course} 
            showCollegeLink={showCollegeLink} 
            college={collegeMap ? collegeMap[course.college_id] : null} 
          />
        </motion.div>
      ))}
    </motion.div>
  );
};

export default CourseGrid; 