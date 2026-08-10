import { createContext, useContext, useState, useEffect } from 'react';
import apiService from '../services/api';

const AppContext = createContext(null);

export const useApp = () => useContext(AppContext);

export const AppProvider = ({ children }) => {
  const [appStatus, setAppStatus] = useState({
    isLoading: true,
    databaseConnected: false,
    sourcesCount: 0,
    announcementsCount: 0,
    lastUpdated: null,
  });
  
  const [sources, setSources] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterState, setFilterState] = useState('');

  // Fetch application status
  const fetchStatus = async () => {
    try {
      const response = await apiService.status();
      setAppStatus({
        isLoading: false,
        databaseConnected: response.data.mongodb_connected,
        sourcesCount: response.data.sources_count,
        announcementsCount: response.data.announcements_count || 0,
        lastUpdated: response.data.last_updated,
      });
    } catch (error) {
      console.error('Error fetching app status:', error);
      setAppStatus({
        ...appStatus,
        isLoading: false,
        error: 'Failed to fetch application status',
      });
    }
  };

  // Fetch sources
  const fetchSources = async () => {
    try {
      const response = await apiService.sources.getAll();
      setSources(response.data);
    } catch (error) {
      console.error('Error fetching sources:', error);
    }
  };

  // Initialize data on app load
  useEffect(() => {
    const initializeData = async () => {
      await fetchStatus();
      await fetchSources();
    };
    
    initializeData();
  }, []);

  // Function to run the crawler
  const runCrawler = async () => {
    try {
      await apiService.crawler.runCrawler();
      return { success: true, message: 'Crawler started successfully' };
    } catch (error) {
      console.error('Error running crawler:', error);
      return { 
        success: false, 
        message: error.response?.data?.message || 'Failed to start crawler' 
      };
    }
  };

  const value = {
    appStatus,
    sources,
    refreshStatus: fetchStatus,
    refreshSources: fetchSources,
    runCrawler,
    searchQuery,
    setSearchQuery,
    filterCategory,
    setFilterCategory,
    filterState,
    setFilterState,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}; 