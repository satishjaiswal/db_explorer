import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { llmAPI } from '../services/api';

const ModelManager = () => {
  const { databaseName } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [llmStatus, setLlmStatus] = useState(null);
  const [modelCatalog, setCatalog] = useState(null);
  const [availableModels, setAvailableModels] = useState([]);
  const [recommendedModels, setRecommendedModels] = useState([]);
  const [installing, setInstalling] = useState({});
  const [activeTab, setActiveTab] = useState('available');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');
      
      const [statusRes, catalogRes, availableRes, recommendedRes] = await Promise.all([
        llmAPI.getStatus(),
        llmAPI.getModelCatalog(),
        llmAPI.getAvailableModels(),
        llmAPI.getRecommendedModels()
      ]);

      setLlmStatus(statusRes.data);
      setCatalog(catalogRes.data);
      setAvailableModels(availableRes.data.models);
      setRecommendedModels(recommendedRes.data.models);
    } catch (err) {
      setError('Failed to load model data: ' + (err.response?.data?.detail || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleInstallModel = async (modelName) => {
    try {
      setInstalling(prev => ({ ...prev, [modelName]: true }));
      setError('');
      setSuccess('');

      const response = await llmAPI.installModel(modelName);
      
      if (response.data.success) {
        setSuccess(`Model "${modelName}" installed successfully!`);
        // Reload data to update availability
        setTimeout(() => {
          loadData();
          setSuccess('');
        }, 2000);
      } else {
        setError(response.data.message);
      }
    } catch (err) {
      setError('Failed to install model: ' + (err.response?.data?.detail || err.message));
    } finally {
      setInstalling(prev => ({ ...prev, [modelName]: false }));
    }
  };

  const handleSetDefault = async (modelName) => {
    try {
      setError('');
      const response = await llmAPI.setDefaultModel(modelName);
      
      if (response.data.success) {
        setSuccess(`Default model set to "${modelName}"`);
        loadData();
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (err) {
      setError('Failed to set default model: ' + (err.response?.data?.detail || err.message));
    }
  };

  const getCategoryIcon = (category) => {
    switch (category) {
      case 'text2sql_specialist': return '🎯';
      case 'general_coder': return '💻';
      case 'heavy_hitter': return '🚀';
      default: return '❓';
    }
  };

  const getHardwareColor = (hardware) => {
    if (hardware.includes('CPU') || hardware.includes('Mac')) return '#28a745';
    if (hardware.includes('GPU')) return '#ffc107';
    if (hardware.includes('High-end') || hardware.includes('Enterprise')) return '#dc3545';
    return '#6c757d';
  };

  if (loading) {
    return <div className="loading">Loading model manager...</div>;
  }

  if (!llmStatus?.ollama_connected) {
    return (
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Model Manager</h2>
          <button 
            className="btn btn-secondary btn-sm"
            onClick={() => navigate(`/database/${databaseName}/ai`)}
          >
            ← Back to AI Assistant
          </button>
        </div>
        <div className="error">
          <h3>Ollama Not Connected</h3>
          <p>Please install and start Ollama to manage AI models.</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">AI Model Manager</h2>
            <p>Database: {databaseName}</p>
            <button 
              className="btn btn-secondary btn-sm mt-1"
              onClick={() => navigate(`/database/${databaseName}/ai`)}
            >
              ← Back to AI Assistant
            </button>
          </div>
          <div className="flex gap-2">
            <span className="btn btn-success btn-sm">
              {availableModels.length} Models Available
            </span>
            <span className="btn btn-secondary btn-sm">
              Current: {llmStatus.current_model}
            </span>
          </div>
        </div>

        {error && <div className="error">{error}</div>}
        {success && <div className="success">{success}</div>}

        <div className="nav" style={{ marginBottom: '1.5rem' }}>
          <button 
            className={`nav-link ${activeTab === 'available' ? 'active' : ''}`}
            onClick={() => setActiveTab('available')}
          >
            Available Models ({availableModels.length})
          </button>
          <button 
            className={`nav-link ${activeTab === 'recommended' ? 'active' : ''}`}
            onClick={() => setActiveTab('recommended')}
          >
            Recommended ({recommendedModels.length})
          </button>
          <button 
            className={`nav-link ${activeTab === 'catalog' ? 'active' : ''}`}
            onClick={() => setActiveTab('catalog')}
          >
            Full Catalog
          </button>
        </div>

        {activeTab === 'available' && (
          <div>
            <h3>Available Models</h3>
            {availableModels.length === 0 ? (
              <p>No models installed. Install recommended models to get started.</p>
            ) : (
              <div className="grid grid-2">
                {availableModels.map((model) => (
                  <div key={model.ollama_name} className="card">
                    <div className="flex-between">
                      <div>
                        <h4>{getCategoryIcon(model.category)} {model.name}</h4>
                        <p><strong>Size:</strong> {model.size}</p>
                        <p><strong>Category:</strong> {model.category.replace('_', ' ')}</p>
                        <p style={{ color: getHardwareColor(model.hardware) }}>
                          <strong>Hardware:</strong> {model.hardware}
                        </p>
                        <p><strong>License:</strong> {model.license}</p>
                      </div>
                      <div className="flex flex-direction-column gap-1">
                        {llmStatus.current_model === model.ollama_name ? (
                          <span className="btn btn-success btn-sm">Default</span>
                        ) : (
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => handleSetDefault(model.ollama_name)}
                          >
                            Set Default
                          </button>
                        )}
                      </div>
                    </div>
                    <p style={{ fontSize: '0.9rem', color: '#666', marginTop: '0.5rem' }}>
                      {model.description}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'recommended' && (
          <div>
            <h3>Recommended Models</h3>
            <p>These models are recommended for SQL generation based on your hardware and use case.</p>
            <div className="grid grid-2">
              {recommendedModels.map((model) => (
                <div key={model.ollama_name} className="card">
                  <div className="flex-between">
                    <div>
                      <h4>{getCategoryIcon(model.category)} {model.name}</h4>
                      <p><strong>Size:</strong> {model.size}</p>
                      <p><strong>Category:</strong> {model.category.replace('_', ' ')}</p>
                      <p style={{ color: getHardwareColor(model.hardware) }}>
                        <strong>Hardware:</strong> {model.hardware}
                      </p>
                      <p><strong>License:</strong> {model.license}</p>
                    </div>
                    <div className="flex flex-direction-column gap-1">
                      {model.available ? (
                        <span className="btn btn-success btn-sm">Installed</span>
                      ) : (
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => handleInstallModel(model.ollama_name)}
                          disabled={installing[model.ollama_name]}
                        >
                          {installing[model.ollama_name] ? 'Installing...' : 'Install'}
                        </button>
                      )}
                    </div>
                  </div>
                  <p style={{ fontSize: '0.9rem', color: '#666', marginTop: '0.5rem' }}>
                    {model.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'catalog' && modelCatalog && (
          <div>
            <h3>Complete Model Catalog</h3>
            <p>All supported models organized by category. Install any model to use with the AI assistant.</p>
            
            {Object.entries(modelCatalog.catalog).map(([category, models]) => (
              models.length > 0 && (
                <div key={category} className="mb-3">
                  <h4>{getCategoryIcon(category)} {modelCatalog.categories[category]?.name || category}</h4>
                  <p style={{ color: '#666', marginBottom: '1rem' }}>
                    {modelCatalog.categories[category]?.description}
                  </p>
                  
                  <div className="grid grid-3">
                    {models.map((model) => (
                      <div key={model.model_key} className="card">
                        <div className="flex-between">
                          <div>
                            <h5>{model.name}</h5>
                            <p><strong>Size:</strong> {model.size}</p>
                            <p style={{ color: getHardwareColor(model.hardware) }}>
                              <strong>Hardware:</strong> {model.hardware}
                            </p>
                          </div>
                          <div>
                            {model.available ? (
                              <span className="btn btn-success btn-sm">Installed</span>
                            ) : (
                              <button
                                className="btn btn-primary btn-sm"
                                onClick={() => handleInstallModel(model.ollama_name)}
                                disabled={installing[model.ollama_name]}
                              >
                                {installing[model.ollama_name] ? 'Installing...' : 'Install'}
                              </button>
                            )}
                          </div>
                        </div>
                        <p style={{ fontSize: '0.8rem', color: '#666', marginTop: '0.5rem' }}>
                          {model.description}
                        </p>
                        <p style={{ fontSize: '0.7rem', color: '#999', marginTop: '0.25rem' }}>
                          License: {model.license}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )
            ))}
          </div>
        )}

        <div className="card mt-3" style={{ backgroundColor: '#f8f9fa' }}>
          <h4>Installation Notes</h4>
          <ul>
            <li><strong>CPU/Mac Friendly:</strong> Models that run well on CPU or Apple Silicon</li>
            <li><strong>GPU Recommended:</strong> Models that benefit from GPU acceleration</li>
            <li><strong>High-end GPU:</strong> Large models requiring significant VRAM</li>
            <li><strong>Installation Time:</strong> Larger models may take several minutes to download</li>
            <li><strong>Storage:</strong> Models are stored locally and can be removed via Ollama CLI</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default ModelManager;
