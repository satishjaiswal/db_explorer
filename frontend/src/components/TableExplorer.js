import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { tableAPI } from '../services/api';

const TableExplorer = () => {
  const { databaseName } = useParams();
  const navigate = useNavigate();
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTable, setNewTable] = useState({
    name: '',
    columns: [{ name: '', type: 'VARCHAR(255)', nullable: true, default: '' }]
  });
  const [creating, setCreating] = useState(false);
  const [showModifyForm, setShowModifyForm] = useState(false);
  const [modifyingTable, setModifyingTable] = useState(null);
  const [tableSchema, setTableSchema] = useState(null);
  const [modifying, setModifying] = useState(false);
  const [alterOperations, setAlterOperations] = useState([]);

  useEffect(() => {
    loadTables();
  }, [databaseName]);

  const loadTables = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await tableAPI.getTables(databaseName);
      setTables(response.data.tables);
    } catch (err) {
      setError('Failed to load tables: ' + (err.response?.data?.detail || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTable = async (e) => {
    e.preventDefault();
    if (!newTable.name.trim() || newTable.columns.length === 0) return;

    try {
      setCreating(true);
      setError('');
      
      const tableData = {
        name: newTable.name.trim(),
        columns: newTable.columns.filter(col => col.name.trim() && col.type.trim())
      };

      await tableAPI.createTable(databaseName, tableData);
      setSuccess(`Table "${newTable.name}" created successfully!`);
      setNewTable({
        name: '',
        columns: [{ name: '', type: 'VARCHAR(255)', nullable: true, default: '' }]
      });
      setShowCreateForm(false);
      loadTables();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error('Table creation error:', err);
      let errorMessage = 'Failed to create table: ';
      
      if (err.response?.data?.detail) {
        errorMessage += err.response.data.detail;
      } else if (err.response?.data?.message) {
        errorMessage += err.response.data.message;
      } else if (err.message) {
        errorMessage += err.message;
      } else {
        errorMessage += 'Unknown error occurred';
      }
      
      setError(errorMessage);
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteTable = async (tableName) => {
    if (!window.confirm(`Are you sure you want to delete table "${tableName}"? This action cannot be undone.`)) {
      return;
    }

    try {
      setError('');
      await tableAPI.deleteTable(databaseName, tableName);
      setSuccess(`Table "${tableName}" deleted successfully!`);
      loadTables();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError('Failed to delete table: ' + (err.response?.data?.detail || err.message));
    }
  };

  const handleTableClick = (tableName) => {
    navigate(`/database/${databaseName}/table/${tableName}`);
  };

  const addColumn = () => {
    setNewTable(prev => ({
      ...prev,
      columns: [...prev.columns, { name: '', type: 'VARCHAR(255)', nullable: true, default: '' }]
    }));
  };

  const removeColumn = (index) => {
    setNewTable(prev => ({
      ...prev,
      columns: prev.columns.filter((_, i) => i !== index)
    }));
  };

  const updateColumn = (index, field, value) => {
    setNewTable(prev => ({
      ...prev,
      columns: prev.columns.map((col, i) => 
        i === index ? { ...col, [field]: value } : col
      )
    }));
  };

  const handleModifyTable = async (tableName) => {
    try {
      setError('');
      setModifyingTable(tableName);
      setShowModifyForm(true);
      
      // Load current table schema
      const response = await tableAPI.getTableSchema(databaseName, tableName);
      setTableSchema(response.data);
      setAlterOperations([]);
    } catch (err) {
      setError('Failed to load table schema: ' + (err.response?.data?.detail || err.message));
    }
  };

  const addAlterOperation = () => {
    setAlterOperations(prev => [...prev, {
      operation: 'add',
      column_name: '',
      new_column_name: '',
      data_type: 'VARCHAR(255)',
      nullable: true,
      default: '',
      using_expression: ''
    }]);
  };

  const removeAlterOperation = (index) => {
    setAlterOperations(prev => prev.filter((_, i) => i !== index));
  };

  const updateAlterOperation = (index, field, value) => {
    setAlterOperations(prev => prev.map((op, i) => 
      i === index ? { ...op, [field]: value } : op
    ));
  };

  const handleAlterTable = async (e) => {
    e.preventDefault();
    if (alterOperations.length === 0) return;

    try {
      setModifying(true);
      setError('');

      // Filter out operations with missing required fields
      const validOperations = alterOperations.filter(op => {
        if (op.operation === 'add') {
          return op.column_name.trim() && op.data_type.trim();
        } else if (op.operation === 'drop') {
          return op.column_name.trim();
        } else if (op.operation === 'modify') {
          return op.column_name.trim() && op.data_type.trim();
        } else if (op.operation === 'rename') {
          return op.column_name.trim() && op.new_column_name.trim();
        }
        return false;
      });

      if (validOperations.length === 0) {
        setError('Please provide valid operation details');
        return;
      }

      const alterData = { operations: validOperations };
      const response = await tableAPI.alterTable(databaseName, modifyingTable, alterData);
      
      setSuccess(`Table "${modifyingTable}" modified successfully! Operations: ${response.data.operations_performed.join(', ')}`);
      setShowModifyForm(false);
      setModifyingTable(null);
      setTableSchema(null);
      setAlterOperations([]);
      loadTables();
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      console.error('Table modification error:', err);
      let errorMessage = 'Failed to modify table: ';
      
      if (err.response?.data?.detail) {
        errorMessage += err.response.data.detail;
      } else if (err.response?.data?.message) {
        errorMessage += err.response.data.message;
      } else if (err.message) {
        errorMessage += err.message;
      } else {
        errorMessage += 'Unknown error occurred';
      }
      
      setError(errorMessage);
    } finally {
      setModifying(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading tables...</div>;
  }

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Tables in "{databaseName}"</h2>
            <button 
              className="btn btn-secondary btn-sm mt-1"
              onClick={() => navigate('/')}
            >
              ← Back to Databases
            </button>
          </div>
          <div className="flex gap-2">
            <button 
              className="btn btn-primary"
              onClick={() => navigate(`/database/${databaseName}/ai`)}
            >
              🤖 Ask AI
            </button>
            <button 
              className="btn btn-primary"
              onClick={() => navigate(`/database/${databaseName}/query`)}
            >
              Query Runner
            </button>
            <button 
              className="btn btn-primary"
              onClick={() => setShowCreateForm(!showCreateForm)}
            >
              {showCreateForm ? 'Cancel' : 'Create Table'}
            </button>
          </div>
        </div>

        {error && <div className="error">{error}</div>}
        {success && <div className="success">{success}</div>}

        {showCreateForm && (
          <div className="card mb-3">
            <h3>Create New Table</h3>
            <form onSubmit={handleCreateTable}>
              <div className="form-group">
                <label className="form-label">Table Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={newTable.name}
                  onChange={(e) => setNewTable(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Enter table name"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Columns</label>
                {newTable.columns.map((column, index) => (
                  <div key={index} className="flex gap-2 mb-2">
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Column name"
                      value={column.name}
                      onChange={(e) => updateColumn(index, 'name', e.target.value)}
                      style={{ flex: 2 }}
                    />
                    <select
                      className="form-input"
                      value={column.type}
                      onChange={(e) => updateColumn(index, 'type', e.target.value)}
                      style={{ flex: 2 }}
                    >
                      <option value="VARCHAR(255)">VARCHAR(255)</option>
                      <option value="TEXT">TEXT</option>
                      <option value="INTEGER">INTEGER</option>
                      <option value="BIGINT">BIGINT</option>
                      <option value="DECIMAL">DECIMAL</option>
                      <option value="BOOLEAN">BOOLEAN</option>
                      <option value="DATE">DATE</option>
                      <option value="TIMESTAMP">TIMESTAMP</option>
                      <option value="UUID">UUID</option>
                    </select>
                    <select
                      className="form-input"
                      value={column.nullable ? 'nullable' : 'not_null'}
                      onChange={(e) => updateColumn(index, 'nullable', e.target.value === 'nullable')}
                      style={{ flex: 1 }}
                    >
                      <option value="nullable">Nullable</option>
                      <option value="not_null">Not Null</option>
                    </select>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Default value"
                      value={column.default}
                      onChange={(e) => updateColumn(index, 'default', e.target.value)}
                      style={{ flex: 1 }}
                    />
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => removeColumn(index)}
                      disabled={newTable.columns.length === 1}
                    >
                      Remove
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={addColumn}
                >
                  Add Column
                </button>
              </div>

              <div className="flex gap-2">
                <button 
                  type="submit" 
                  className="btn btn-success"
                  disabled={creating}
                >
                  {creating ? 'Creating...' : 'Create Table'}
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

        {showModifyForm && tableSchema && (
          <div className="card mb-3">
            <h3>Modify Table: {modifyingTable}</h3>
            
            {/* Current Schema Display */}
            <div className="mb-4">
              <h4>Current Schema</h4>
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Column Name</th>
                      <th>Data Type</th>
                      <th>Nullable</th>
                      <th>Default</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tableSchema.columns.map((col, index) => (
                      <tr key={index}>
                        <td>{col.column_name}</td>
                        <td>{col.data_type}</td>
                        <td>{col.is_nullable === 'YES' ? 'Yes' : 'No'}</td>
                        <td>{col.column_default || 'None'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <form onSubmit={handleAlterTable}>
              <div className="form-group">
                <label className="form-label">Schema Modifications</label>
                {alterOperations.map((operation, index) => (
                  <div key={index} className="card p-3 mb-3">
                    <div className="flex gap-2 mb-2">
                      <select
                        className="form-input"
                        value={operation.operation}
                        onChange={(e) => updateAlterOperation(index, 'operation', e.target.value)}
                        style={{ flex: 1 }}
                      >
                        <option value="add">Add Column</option>
                        <option value="drop">Drop Column</option>
                        <option value="modify">Modify Column</option>
                        <option value="rename">Rename Column</option>
                      </select>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => removeAlterOperation(index)}
                      >
                        Remove
                      </button>
                    </div>

                    {operation.operation === 'add' && (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          className="form-input"
                          placeholder="Column name"
                          value={operation.column_name}
                          onChange={(e) => updateAlterOperation(index, 'column_name', e.target.value)}
                          style={{ flex: 2 }}
                        />
                        <select
                          className="form-input"
                          value={operation.data_type}
                          onChange={(e) => updateAlterOperation(index, 'data_type', e.target.value)}
                          style={{ flex: 2 }}
                        >
                          <option value="VARCHAR(255)">VARCHAR(255)</option>
                          <option value="TEXT">TEXT</option>
                          <option value="INTEGER">INTEGER</option>
                          <option value="BIGINT">BIGINT</option>
                          <option value="DECIMAL">DECIMAL</option>
                          <option value="BOOLEAN">BOOLEAN</option>
                          <option value="DATE">DATE</option>
                          <option value="TIMESTAMP">TIMESTAMP</option>
                          <option value="UUID">UUID</option>
                        </select>
                        <select
                          className="form-input"
                          value={operation.nullable ? 'nullable' : 'not_null'}
                          onChange={(e) => updateAlterOperation(index, 'nullable', e.target.value === 'nullable')}
                          style={{ flex: 1 }}
                        >
                          <option value="nullable">Nullable</option>
                          <option value="not_null">Not Null</option>
                        </select>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="Default value"
                          value={operation.default}
                          onChange={(e) => updateAlterOperation(index, 'default', e.target.value)}
                          style={{ flex: 1 }}
                        />
                      </div>
                    )}

                    {operation.operation === 'drop' && (
                      <div className="flex gap-2">
                        <select
                          className="form-input"
                          value={operation.column_name}
                          onChange={(e) => updateAlterOperation(index, 'column_name', e.target.value)}
                          style={{ flex: 1 }}
                        >
                          <option value="">Select column to drop</option>
                          {tableSchema.columns.map((col) => (
                            <option key={col.column_name} value={col.column_name}>
                              {col.column_name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {operation.operation === 'modify' && (
                      <div>
                        <div className="flex gap-2 mb-2">
                          <select
                            className="form-input"
                            value={operation.column_name}
                            onChange={(e) => updateAlterOperation(index, 'column_name', e.target.value)}
                            style={{ flex: 2 }}
                          >
                            <option value="">Select column to modify</option>
                            {tableSchema.columns.map((col) => (
                              <option key={col.column_name} value={col.column_name}>
                                {col.column_name}
                              </option>
                            ))}
                          </select>
                          <select
                            className="form-input"
                            value={operation.data_type}
                            onChange={(e) => updateAlterOperation(index, 'data_type', e.target.value)}
                            style={{ flex: 2 }}
                          >
                            <option value="VARCHAR(255)">VARCHAR(255)</option>
                            <option value="TEXT">TEXT</option>
                            <option value="INTEGER">INTEGER</option>
                            <option value="BIGINT">BIGINT</option>
                            <option value="DECIMAL">DECIMAL</option>
                            <option value="BOOLEAN">BOOLEAN</option>
                            <option value="DATE">DATE</option>
                            <option value="TIMESTAMP">TIMESTAMP</option>
                            <option value="UUID">UUID</option>
                          </select>
                          <select
                            className="form-input"
                            value={operation.nullable ? 'nullable' : 'not_null'}
                            onChange={(e) => updateAlterOperation(index, 'nullable', e.target.value === 'nullable')}
                            style={{ flex: 1 }}
                          >
                            <option value="nullable">Nullable</option>
                            <option value="not_null">Not Null</option>
                          </select>
                          <input
                            type="text"
                            className="form-input"
                            placeholder="Default value"
                            value={operation.default}
                            onChange={(e) => updateAlterOperation(index, 'default', e.target.value)}
                            style={{ flex: 1 }}
                          />
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            className="form-input"
                            placeholder="USING expression (e.g., column_name::uuid) - optional"
                            value={operation.using_expression}
                            onChange={(e) => updateAlterOperation(index, 'using_expression', e.target.value)}
                            style={{ flex: 1 }}
                          />
                          <small className="text-muted" style={{ flex: 1, alignSelf: 'center' }}>
                            Use USING for type conversions that can't be done automatically
                          </small>
                        </div>
                      </div>
                    )}

                    {operation.operation === 'rename' && (
                      <div className="flex gap-2">
                        <select
                          className="form-input"
                          value={operation.column_name}
                          onChange={(e) => updateAlterOperation(index, 'column_name', e.target.value)}
                          style={{ flex: 1 }}
                        >
                          <option value="">Select column to rename</option>
                          {tableSchema.columns.map((col) => (
                            <option key={col.column_name} value={col.column_name}>
                              {col.column_name}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="New column name"
                          value={operation.new_column_name}
                          onChange={(e) => updateAlterOperation(index, 'new_column_name', e.target.value)}
                          style={{ flex: 1 }}
                        />
                      </div>
                    )}
                  </div>
                ))}
                
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={addAlterOperation}
                >
                  Add Operation
                </button>
              </div>

              <div className="flex gap-2">
                <button 
                  type="submit" 
                  className="btn btn-success"
                  disabled={modifying || alterOperations.length === 0}
                >
                  {modifying ? 'Modifying...' : 'Apply Changes'}
                </button>
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowModifyForm(false);
                    setModifyingTable(null);
                    setTableSchema(null);
                    setAlterOperations([]);
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {tables.length === 0 ? (
          <div className="text-center">
            <p>No tables found in this database. Create your first table to get started.</p>
          </div>
        ) : (
          <div className="grid grid-3">
            {tables.map((table) => (
              <div 
                key={table.name} 
                className="table-item"
                onClick={() => handleTableClick(table.name)}
              >
                <div className="flex-between">
                  <div>
                    <h3>{table.name}</h3>
                    <p><strong>Schema:</strong> {table.schema}</p>
                    <p><strong>Owner:</strong> {table.owner}</p>
                    <p><strong>Size:</strong> {table.size}</p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      className="btn btn-warning btn-sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleModifyTable(table.name);
                      }}
                    >
                      Modify
                    </button>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteTable(table.name);
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default TableExplorer;
