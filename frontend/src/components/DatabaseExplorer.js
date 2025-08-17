import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { databaseAPI } from '../services/api';

const DatabaseExplorer = () => {
  const [databases, setDatabases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newDatabaseName, setNewDatabaseName] = useState('');
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    loadDatabases();
  }, []);

  const loadDatabases = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await databaseAPI.getDatabases();
      setDatabases(response.data.databases);
    } catch (err) {
      setError('Failed to load databases: ' + (err.response?.data?.detail || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDatabase = async (e) => {
    e.preventDefault();
    if (!newDatabaseName.trim()) return;

    try {
      setCreating(true);
      setError('');
      await databaseAPI.createDatabase(newDatabaseName.trim());
      setSuccess(`Database "${newDatabaseName}" created successfully!`);
      setNewDatabaseName('');
      setShowCreateForm(false);
      loadDatabases();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError('Failed to create database: ' + (err.response?.data?.detail || err.message));
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteDatabase = async (databaseName) => {
    if (!window.confirm(`Are you sure you want to delete database "${databaseName}"? This action cannot be undone.`)) {
      return;
    }

    try {
      setError('');
      await databaseAPI.deleteDatabase(databaseName);
      setSuccess(`Database "${databaseName}" deleted successfully!`);
      loadDatabases();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError('Failed to delete database: ' + (err.response?.data?.detail || err.message));
    }
  };

  const handleDatabaseClick = (databaseName) => {
    navigate(`/database/${databaseName}`);
  };

  if (loading) {
    return <div className="loading">Loading databases...</div>;
  }

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">📊 PostgreSQL Databases</h2>
            <p className="card-subtitle">Manage and explore your database connections</p>
          </div>
          <button 
            className="btn btn-primary"
            onClick={() => setShowCreateForm(!showCreateForm)}
          >
            {showCreateForm ? '✕ Cancel' : '➕ Create Database'}
          </button>
        </div>

        {error && <div className="error">{error}</div>}
        {success && <div className="success">{success}</div>}

        {showCreateForm && (
          <div className="create-form-card">
            <div className="create-form-header">
              <h3>🆕 Create New Database</h3>
              <p>Enter a name for your new PostgreSQL database</p>
            </div>
            <form onSubmit={handleCreateDatabase}>
              <div className="form-group">
                <label className="form-label">Database Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={newDatabaseName}
                  onChange={(e) => setNewDatabaseName(e.target.value)}
                  placeholder="e.g., my_application_db"
                  required
                  autoFocus
                />
                <small className="form-hint">
                  Use lowercase letters, numbers, and underscores only
                </small>
              </div>
              <div className="form-actions">
                <button 
                  type="submit" 
                  className="btn btn-success"
                  disabled={creating}
                >
                  {creating ? '⏳ Creating...' : '✅ Create Database'}
                </button>
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowCreateForm(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {databases.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🗄️</div>
            <h3>No databases found</h3>
            <p>Create your first database to get started with data exploration</p>
            <button 
              className="btn btn-primary"
              onClick={() => setShowCreateForm(true)}
            >
              ➕ Create Your First Database
            </button>
          </div>
        ) : (
          <>
            <div className="database-stats">
              <div className="stat-item">
                <span className="stat-number">{databases.length}</span>
                <span className="stat-label">Database{databases.length !== 1 ? 's' : ''}</span>
              </div>
            </div>
            <div className="grid grid-2">
              {databases.map((database) => (
                <div 
                  key={database.name} 
                  className="database-item"
                  onClick={() => handleDatabaseClick(database.name)}
                >
                  <div className="database-item-header">
                    <div className="database-icon">🗃️</div>
                    <div className="database-info">
                      <h3>{database.name}</h3>
                      <span className="database-badge">PostgreSQL</span>
                    </div>
                    <button
                      className="btn btn-danger btn-sm delete-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteDatabase(database.name);
                      }}
                      title="Delete database"
                    >
                      🗑️
                    </button>
                  </div>
                  <div className="database-details">
                    <div className="detail-item">
                      <span className="detail-label">Size:</span>
                      <span className="detail-value">{database.size}</span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">Collation:</span>
                      <span className="detail-value">{database.collation}</span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">Character Type:</span>
                      <span className="detail-value">{database.ctype}</span>
                    </div>
                  </div>
                  <div className="database-actions">
                    <span className="action-hint">Click to explore →</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default DatabaseExplorer;
