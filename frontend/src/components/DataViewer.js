import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { tableAPI } from '../services/api';

const DataViewer = () => {
  const { databaseName, tableName } = useParams();
  const navigate = useNavigate();
  const [tableData, setTableData] = useState(null);
  const [schema, setSchema] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(200);

  useEffect(() => {
    loadTableData();
    loadTableSchema();
  }, [databaseName, tableName, currentPage, pageSize]);

  const loadTableData = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await tableAPI.getTableData(databaseName, tableName, currentPage, pageSize);
      setTableData(response.data);
    } catch (err) {
      setError('Failed to load table data: ' + (err.response?.data?.detail || err.message));
    } finally {
      setLoading(false);
    }
  };

  const loadTableSchema = async () => {
    try {
      const response = await tableAPI.getTableSchema(databaseName, tableName);
      setSchema(response.data.columns);
    } catch (err) {
      console.error('Failed to load table schema:', err);
    }
  };

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
  };

  const handlePageSizeChange = (newPageSize) => {
    setPageSize(newPageSize);
    setCurrentPage(1);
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

  const renderPagination = () => {
    if (!tableData || tableData.total_pages <= 1) return null;

    const { page, total_pages, total_count } = tableData;
    const startRecord = (page - 1) * pageSize + 1;
    const endRecord = Math.min(page * pageSize, total_count);

    return (
      <div className="pagination">
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => handlePageChange(1)}
          disabled={page === 1}
        >
          First
        </button>
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => handlePageChange(page - 1)}
          disabled={page === 1}
        >
          Previous
        </button>
        
        <div className="pagination-info">
          Page {page} of {total_pages} | 
          Records {startRecord}-{endRecord} of {total_count}
        </div>
        
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => handlePageChange(page + 1)}
          disabled={page === total_pages}
        >
          Next
        </button>
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => handlePageChange(total_pages)}
          disabled={page === total_pages}
        >
          Last
        </button>
      </div>
    );
  };

  if (loading) {
    return <div className="loading">Loading table data...</div>;
  }

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Data: {tableName}</h2>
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
                onClick={() => navigate(`/database/${databaseName}/table/${tableName}/schema`)}
              >
                View Schema
              </button>
            </div>
          </div>
          <div className="flex gap-2 align-items-center">
            <label className="form-label" style={{ marginBottom: 0 }}>
              Rows per page:
            </label>
            <select
              className="form-input"
              value={pageSize}
              onChange={(e) => handlePageSizeChange(Number(e.target.value))}
              style={{ width: 'auto' }}
            >
              <option value={50}>50</option>
              <option value={100}>100</option>
              <option value={200}>200</option>
              <option value={500}>500</option>
              <option value={1000}>1000</option>
            </select>
          </div>
        </div>

        {error && <div className="error">{error}</div>}

        {tableData && (
          <>
            {tableData.data.length === 0 ? (
              <div className="text-center">
                <p>No data found in this table.</p>
              </div>
            ) : (
              <>
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        {Object.keys(tableData.data[0]).map((column) => (
                          <th key={column}>{column}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {tableData.data.map((row, index) => (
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
                {renderPagination()}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default DataViewer;
