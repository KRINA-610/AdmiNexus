import React from 'react';
import { motion } from 'framer-motion';
import CollegeCard from './ui/CollegeCard';

const CollegeGrid = ({
  colleges,
  loading = false,
  emptyMessage = "No colleges found",
  showCourseCount = false,
  courseCountMap = {}
}) => {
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

  if (!colleges || colleges.length === 0) {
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
      {colleges.map((college) => (
        <motion.div 
          key={college.college_id}
          variants={cardVariants}
        >
          <CollegeCard 
            college={college} 
            courseCount={showCourseCount ? courseCountMap[college.college_id] || 0 : null} 
          />
        </motion.div>
      ))}
    </motion.div>
  );
};

export default CollegeGrid; 