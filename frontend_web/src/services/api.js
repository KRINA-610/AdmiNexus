import axios from 'axios';

// Set up base API URL from environment variable or default to Flask backend
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

// Create an axios instance with default config
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 second timeout
});

// Add request interceptor for authentication
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Add response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // Handle specific error cases
    if (error.response) {
      // Server responded with an error status
      const { status } = error.response;
      
      if (status === 401) {
        // Unauthorized - clear storage and redirect to login
        localStorage.removeItem('auth_token');
        localStorage.removeItem('user');
        
        // Redirect to login only if not already on login page
        if (!window.location.pathname.includes('/login')) {
          window.location.href = '/login';
        }
      } else if (status === 503) {
        console.error('API Service Unavailable:', error.response.data.message || 'MongoDB connection failed');
      }
    } else if (error.request) {
      // Request was made but no response received
      console.error('API Request Timeout:', 'No response received from server');
    } else {
      // Something else caused the error
      console.error('API Error:', error.message);
    }
    
    return Promise.reject(error);
  }
);

// Helper to build query parameters
const buildQueryParams = (params = {}) => {
  const queryParams = new URLSearchParams();
  
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      queryParams.append(key, value);
    }
  });
  
  return queryParams.toString();
};

// Helper to handle fallback to local mock data
const handleApiError = async (error, fallbackData = []) => {
  console.error('API Error:', error);
  return { data: fallbackData };
};

// API service object
const apiService = {
  // Auth endpoints
  auth: {
    login: (credentials) => 
      apiClient.post('/login', credentials)
        .catch(error => handleApiError(error, { message: 'Login failed', token: null })),
    
    register: (userData) => 
      apiClient.post('/register', userData)
        .catch(error => handleApiError(error, { message: 'Registration failed' })),
    
    getCurrentUser: () => 
      apiClient.get('/user')
        .catch(error => handleApiError(error, null)),
    
    logout: () => {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('user');
    },
  },
  
  // Colleges endpoints
  colleges: {
    getAll: (params) => {
      const queryString = buildQueryParams(params);
      return apiClient.get(`/colleges${queryString ? `?${queryString}` : ''}`)
        .catch(error => handleApiError(error, { colleges: [], total: 0, page: 1, total_pages: 1 }));
    },
    
    getById: (id) => 
      apiClient.get(`/colleges/${id}`)
        .catch(error => handleApiError(error, null)),
    
    search: (query, params) => {
      const queryParams = { ...params, query };
      const queryString = buildQueryParams(queryParams);
      return apiClient.get(`/colleges/search${queryString ? `?${queryString}` : ''}`)
        .catch(error => handleApiError(error, { colleges: [], total: 0, page: 1, total_pages: 1 }));
    },
    
    getFilters: () => 
      apiClient.get('/colleges/filters')
        .catch(error => handleApiError(error, { locations: [], categories: [], ratings: [] })),
  },
  
  // Courses endpoints
  courses: {
    getAll: (params) => {
      const queryString = buildQueryParams(params);
      return apiClient.get(`/courses${queryString ? `?${queryString}` : ''}`)
        .catch(error => handleApiError(error, { courses: [], total: 0, page: 1, total_pages: 1 }));
    },
    
    getById: (id) => 
      apiClient.get(`/courses/${id}`)
        .catch(error => handleApiError(error, null)),
    
    getByCollegeId: (collegeId, params) => {
      const queryString = buildQueryParams(params);
      return apiClient.get(`/colleges/${collegeId}/courses${queryString ? `?${queryString}` : ''}`)
        .catch(error => handleApiError(error, { courses: [], total: 0, page: 1, total_pages: 1 }));
    },
    
    search: (query, params) => {
      const queryParams = { ...params, query };
      const queryString = buildQueryParams(queryParams);
      return apiClient.get(`/courses/search${queryString ? `?${queryString}` : ''}`)
        .catch(error => handleApiError(error, { courses: [], total: 0, page: 1, total_pages: 1 }));
    },
    
    getFilters: () => 
      apiClient.get('/courses/filters')
        .catch(error => handleApiError(error, { 
          categories: [], 
          admission_types: [], 
          durations: [], 
          fee_ranges: [] 
        })),
  },
  
  // Announcements endpoints
  announcements: {
    getAll: (params) => {
      const queryString = buildQueryParams(params);
      return apiClient.get(`/announcements${queryString ? `?${queryString}` : ''}`)
        .catch(error => handleApiError(error, { announcements: [], total: 0, page: 1, total_pages: 1 }));
    },
    
    getById: (id) => 
      apiClient.get(`/announcements/${id}`)
        .catch(error => handleApiError(error, null)),
    
    search: (query, params) => {
      const queryParams = { ...params, q: query };
      const queryString = buildQueryParams(queryParams);
      return apiClient.get(`/search${queryString ? `?${queryString}` : ''}`)
        .catch(error => handleApiError(error, { results: [], count: 0 }));
    },
  },
  
  // User related endpoints
  user: {
    getSavedColleges: () => 
      apiClient.get('/user/saved-colleges')
        .catch(error => handleApiError(error, [])),
    
    saveCollege: (collegeId) => 
      apiClient.post(`/user/saved-colleges/${collegeId}`)
        .catch(error => handleApiError(error, { message: 'Failed to save college' })),
    
    unsaveCollege: (collegeId) => 
      apiClient.delete(`/user/saved-colleges/${collegeId}`)
        .catch(error => handleApiError(error, { message: 'Failed to unsave college' })),
    
    updateProfile: (profileData) => 
      apiClient.put('/user/profile', profileData)
        .catch(error => handleApiError(error, { message: 'Failed to update profile' })),
  },
  
  // Status endpoint
  getApiStatus: () => 
    apiClient.get('/status')
      .catch(error => handleApiError(error, { mongodb_connected: false })),
};

export default apiService; 