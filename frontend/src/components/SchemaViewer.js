import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { tableAPI } from '../services/api';

const SchemaViewer = () => {
  const { databaseName, tableName } = useParams();
  const navigate = useNavigate();
  const [schema, setSchema] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadTableSchema();
  }, [databaseName, tableName]);

  const loadTableSchema = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await tableAPI.getTableSchema(databaseName, tableName);
      setSchema(response.data.columns);
    } catch (err) {
      setError('Failed to load table schema: ' + (err.response?.data?.detail || err.message));
    } finally {
      setLoading(false);
    }
  };

  const formatDataType = (column) => {
    let dataType = column.data_type;
    
    if (column.character_maximum_length) {
      dataType += `(${column.character_maximum_length})`;
    } else if (column.numeric_precision && column.numeric_scale !== null) {
      dataType += `(${column.numeric_precision},${column.numeric_scale})`;
    } else if (column.numeric_precision) {
      dataType += `(${column.numeric_precision})`;
    }
    
    return dataType;
  };

  if (loading) {
    return <div className="loading">Loading table schema...</div>;
  }

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Schema: {tableName}</h2>
            <p>Database: {databaseName}</p>
            <div className="flex gap-2 mt-2">
              <button 
                className="btn btn-secondary btn-sm"
                onClick={() => navigate(`/database/${databaseName}`)}
              >
                ← Back to Tables
              </button>
              <button 
                className="btn btn-secondary btn-sm"
                onClick={() => navigate(`/database/${databaseName}/table/${tableName}`)}
              >
                View Data
              </button>
            </div>
          </div>
        </div>

        {error && <div className="error">{error}</div>}

        {schema.length === 0 ? (
          <div className="text-center">
            <p>No schema information found for this table.</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Column Name</th>
                  <th>Data Type</th>
                  <th>Nullable</th>
                  <th>Default Value</th>
                  <th>Max Length</th>
                  <th>Precision</th>
                  <th>Scale</th>
                </tr>
              </thead>
              <tbody>
                {schema.map((column, index) => (
                  <tr key={index}>
                    <td>
                      <strong>{column.column_name}</strong>
                    </td>
                    <td>
                      <code>{formatDataType(column)}</code>
                    </td>
                    <td>
                      <span className={`btn btn-sm ${column.is_nullable === 'YES' ? 'btn-secondary' : 'btn-danger'}`}>
                        {column.is_nullable === 'YES' ? 'Yes' : 'No'}
                      </span>
                    </td>
                    <td>
                      {column.column_default ? (
                        <code>{column.column_default}</code>
                      ) : (
                        <span style={{ color: '#999', fontStyle: 'italic' }}>None</span>
                      )}
                    </td>
                    <td>
                      {column.character_maximum_length || (
                        <span style={{ color: '#999', fontStyle: 'italic' }}>N/A</span>
                      )}
                    </td>
                    <td>
                      {column.numeric_precision || (
                        <span style={{ color: '#999', fontStyle: 'italic' }}>N/A</span>
                      )}
                    </td>
                    <td>
                      {column.numeric_scale !== null ? column.numeric_scale : (
                        <span style={{ color: '#999', fontStyle: 'italic' }}>N/A</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-3">
          <h3>SQL Definition</h3>
          <div className="card" style={{ backgroundColor: '#f8f9fa' }}>
            <pre style={{ 
              margin: 0, 
              fontFamily: 'Monaco, Menlo, Ubuntu Mono, monospace',
              fontSize: '0.9rem',
              whiteSpace: 'pre-wrap'
            }}>
{`CREATE TABLE "${tableName}" (
${schema.map(column => {
  let line = `  "${column.column_name}" ${formatDataType(column)}`;
  if (column.is_nullable === 'NO') {
    line += ' NOT NULL';
  }
  if (column.column_default) {
    line += ` DEFAULT ${column.column_default}`;
  }
  return line;
}).join(',\n')}
);`}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SchemaViewer;
