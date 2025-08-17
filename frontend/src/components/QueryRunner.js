import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { queryAPI } from '../services/api';

const QueryRunner = () => {
  const { databaseName } = useParams();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [queryHistory, setQueryHistory] = useState([]);

  const executeQuery = async () => {
    if (!query.trim()) return;

    try {
      setLoading(true);
      setError('');
      const response = await queryAPI.executeQuery(databaseName, query.trim());
      const result = response.data;
      
      setResults(result);
      
      // Add to query history
      const historyItem = {
        query: query.trim(),
        timestamp: new Date().toLocaleString(),
        success: result.success
      };
      setQueryHistory(prev => [historyItem, ...prev.slice(0, 9)]); // Keep last 10 queries
      
    } catch (err) {
      setError('Failed to execute query: ' + (err.response?.data?.detail || err.message));
    } finally {
      setLoading(false);
    }
  };

  const loadSampleQuery = (sampleQuery) => {
    setQuery(sampleQuery);
  };

  const formatCellValue = (value) => {
    if (value === null || value === undefined) {
      return <span style={{ color: '#999', fontStyle: 'italic' }}>NULL</span>;
    }
    if (typeof value === 'boolean') {
      return value.toString();
    }
    if (typeof value === 'object') {
      return JSON.stringify(value);
    }
    return String(value);
  };

  const sampleQueries = [
    'SELECT * FROM information_schema.tables WHERE table_schema = \'public\';',
    'SELECT table_name, column_name, data_type FROM information_schema.columns WHERE table_schema = \'public\';',
    'SELECT schemaname, tablename, tableowner FROM pg_tables WHERE schemaname = \'public\';',
    'SELECT datname FROM pg_database WHERE datistemplate = false;'
  ];

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Query Runner</h2>
            <p>Database: {databaseName}</p>
            <button 
              className="btn btn-secondary btn-sm mt-1"
              onClick={() => navigate(`/database/${databaseName}`)}
            >
              ← Back to Tables
            </button>
          </div>
        </div>

        {error && <div className="error">{error}</div>}

        <div className="query-editor">
          <div className="form-group">
            <label className="form-label">SQL Query</label>
            <textarea
              className="form-input form-textarea"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter your SQL query here..."
              rows={8}
              style={{ fontFamily: 'Monaco, Menlo, Ubuntu Mono, monospace' }}
            />
          </div>

          <div className="flex gap-2 mb-3">
            <button 
              className="btn btn-primary"
              onClick={executeQuery}
              disabled={loading || !query.trim()}
            >
              {loading ? 'Executing...' : 'Execute Query'}
            </button>
            <button 
              className="btn btn-secondary"
              onClick={() => setQuery('')}
            >
              Clear
            </button>
          </div>

          <div className="mb-3">
            <h4>Sample Queries</h4>
            <div className="grid grid-2">
              {sampleQueries.map((sampleQuery, index) => (
                <button
                  key={index}
                  className="btn btn-secondary btn-sm"
                  onClick={() => loadSampleQuery(sampleQuery)}
                  style={{ 
                    textAlign: 'left', 
                    fontFamily: 'Monaco, Menlo, Ubuntu Mono, monospace',
                    fontSize: '0.75rem',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}
                >
                  {sampleQuery}
                </button>
              ))}
            </div>
          </div>
        </div>

        {results && (
          <div className="query-results">
            <div className="query-results-header">
              <h3>Query Results</h3>
              <div className="flex gap-2">
                <span className={`btn btn-sm ${results.success ? 'btn-success' : 'btn-danger'}`}>
                  {results.success ? 'Success' : 'Error'}
                </span>
                <span className="btn btn-secondary btn-sm">
                  Type: {results.query_type}
                </span>
              </div>
            </div>

            {!results.success && results.error && (
              <div className="error">
                <strong>Error:</strong> {results.error}
              </div>
            )}

            {results.success && results.message && (
              <div className="success">
                <strong>Result:</strong> {results.message}
              </div>
            )}

            {results.success && results.data && results.data.length > 0 && (
              <>
                <div className="mb-2">
                  <strong>Rows returned:</strong> {results.row_count}
                </div>
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        {Object.keys(results.data[0]).map((column) => (
                          <th key={column}>{column}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {results.data.map((row, index) => (
                        <tr key={index}>
                          {Object.values(row).map((value, cellIndex) => (
                            <td key={cellIndex}>
                              {formatCellValue(value)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {results.success && results.data && results.data.length === 0 && results.query_type === 'SELECT' && (
              <div className="text-center">
                <p>Query executed successfully but returned no rows.</p>
              </div>
            )}
          </div>
        )}

        {queryHistory.length > 0 && (
          <div className="mt-3">
            <h4>Query History</h4>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Query</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {queryHistory.map((item, index) => (
                    <tr key={index}>
                      <td>{item.timestamp}</td>
                      <td style={{ 
                        fontFamily: 'Monaco, Menlo, Ubuntu Mono, monospace',
                        fontSize: '0.8rem',
                        maxWidth: '300px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}>
                        {item.query}
                      </td>
                      <td>
                        <span className={`btn btn-sm ${item.success ? 'btn-success' : 'btn-danger'}`}>
                          {item.success ? 'Success' : 'Error'}
                        </span>
                      </td>
                      <td>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => setQuery(item.query)}
                        >
                          Load
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default QueryRunner;
