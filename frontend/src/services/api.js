import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:8000';
const API_VERSION = process.env.REACT_APP_API_VERSION || 'v1';

const api = axios.create({
  baseURL: `${API_BASE_URL}/api/${API_VERSION}`,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    console.log(`API Response: ${response.status} ${response.config.url}`);
    return response;
  },
  (error) => {
    console.error('API Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

// Database API
export const databaseAPI = {
  // Get all databases
  getDatabases: () => api.get('/databases'),
  
  // Create a new database
  createDatabase: (name) => api.post('/databases', { name }),
  
  // Delete a database
  deleteDatabase: (name) => api.delete(`/databases/${name}`),
};

// Table API
export const tableAPI = {
  // Get tables in a database
  getTables: (databaseName) => api.get(`/databases/${databaseName}/tables`),
  
  // Get table schema
  getTableSchema: (databaseName, tableName) => 
    api.get(`/databases/${databaseName}/tables/${tableName}/schema`),
  
  // Get table data with pagination
  getTableData: (databaseName, tableName, page = 1, pageSize = 200) => 
    api.get(`/databases/${databaseName}/tables/${tableName}/data`, {
      params: { page, page_size: pageSize }
    }),
  
  // Create a new table
  createTable: (databaseName, tableData) => 
    api.post(`/databases/${databaseName}/tables`, tableData),
  
  // Delete a table
  deleteTable: (databaseName, tableName) => 
    api.delete(`/databases/${databaseName}/tables/${tableName}`),
  
  // Alter table schema
  alterTable: (databaseName, tableName, alterData) => 
    api.put(`/databases/${databaseName}/tables/${tableName}/alter`, alterData),
};

// Query API
export const queryAPI = {
  // Execute custom query
  executeQuery: (databaseName, query) => 
    api.post(`/databases/${databaseName}/query`, { query }),
  
  // Health check
  healthCheck: () => api.get('/health'),
};

// LLM API
export const llmAPI = {
  // Get LLM status
  getStatus: () => api.get('/llm/status'),
  
  // Get available models
  getAvailableModels: () => api.get('/llm/models/available'),
  
  // Get recommended models
  getRecommendedModels: () => api.get('/llm/models/recommended'),
  
  // Get model catalog
  getModelCatalog: () => api.get('/llm/models/catalog'),
  
  // Install a model
  installModel: (modelName) => api.post('/llm/models/install', { model_name: modelName }),
  
  // Set default model
  setDefaultModel: (modelName) => api.post(`/llm/models/set-default/${modelName}`),
  
  // Generate SQL from natural language
  generateSQL: (databaseName, question, modelName = null) => 
    api.post(`/llm/databases/${databaseName}/generate-sql`, { 
      question, 
      model_name: modelName 
    }),
  
  // Get setup guide
  getSetupGuide: () => api.get('/llm/setup-guide'),
};

export default api;
