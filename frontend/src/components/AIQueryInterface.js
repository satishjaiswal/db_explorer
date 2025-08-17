import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { llmAPI, queryAPI } from '../services/api';

const AIQueryInterface = () => {
  const { databaseName } = useParams();
  const navigate = useNavigate();
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [llmStatus, setLlmStatus] = useState(null);
  const [availableModels, setAvailableModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [queryHistory, setQueryHistory] = useState([]);
  const [showSetup, setShowSetup] = useState(false);
  const [setupGuide, setSetupGuide] = useState(null);

  useEffect(() => {
    loadLLMStatus();
    loadAvailableModels();
    loadSetupGuide();
  }, []);

  const loadLLMStatus = async () => {
    try {
      const response = await llmAPI.getStatus();
      setLlmStatus(response.data);
      if (response.data.current_model) {
        setSelectedModel(response.data.current_model);
      }
    } catch (err) {
      console.error('Failed to load LLM status:', err);
    }
  };

  const loadAvailableModels = async () => {
    try {
      const response = await llmAPI.getAvailableModels();
      setAvailableModels(response.data.models);
    } catch (err) {
      console.error('Failed to load available models:', err);
    }
  };

  const loadSetupGuide = async () => {
    try {
      const response = await llmAPI.getSetupGuide();
      setSetupGuide(response.data);
    } catch (err) {
      console.error('Failed to load setup guide:', err);
    }
  };

  const handleAskAI = async () => {
    if (!question.trim()) return;

    try {
      setLoading(true);
      setError('');
      setResult(null);

      const response = await llmAPI.generateSQL(databaseName, question.trim(), selectedModel);
      const aiResult = response.data;

      if (aiResult.success) {
        setResult(aiResult);
        
        // Add to history
        const historyItem = {
          question: question.trim(),
          sql: aiResult.sql,
          model: aiResult.model_used,
          timestamp: new Date().toLocaleString(),
          success: true
        };
        setQueryHistory(prev => [historyItem, ...prev.slice(0, 9)]);
      } else {
        setError(aiResult.error || 'Failed to generate SQL');
      }
    } catch (err) {
      setError('Failed to generate SQL: ' + (err.response?.data?.detail || err.message));
    } finally {
      setLoading(false);
    }
  };

  const executeGeneratedSQL = async () => {
    if (!result?.sql) return;

    try {
      setLoading(true);
      const response = await queryAPI.executeQuery(databaseName, result.sql);
      const queryResult = response.data;

      setResult(prev => ({
        ...prev,
        executed: true,
        queryResult: queryResult
      }));
    } catch (err) {
      setError('Failed to execute query: ' + (err.response?.data?.detail || err.message));
    } finally {
      setLoading(false);
    }
  };

  const loadHistoryItem = (item) => {
    setQuestion(item.question);
    setResult({
      success: true,
      sql: item.sql,
      model_used: item.model,
      natural_language: item.question,
      explanation: `Previously generated using ${item.model}`
    });
  };

  const sampleQuestions = [
    "Show me all tables in this database",
    "What are the column names and types for each table?",
    "Find the largest tables by size",
    "Show me recent data from all tables",
    "Count the number of rows in each table"
  ];

  if (!llmStatus) {
    return <div className="loading">Loading AI interface...</div>;
  }

  if (!llmStatus.enabled || !llmStatus.ollama_connected) {
    return (
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">AI Query Assistant</h2>
          <p>Database: {databaseName}</p>
          <button 
            className="btn btn-secondary btn-sm mt-1"
            onClick={() => navigate(`/database/${databaseName}`)}
          >
            ← Back to Tables
          </button>
        </div>

        <div className="error">
          <h3>AI Assistant Not Available</h3>
          {!llmStatus.ollama_connected ? (
            <p>Ollama is not running or accessible. Please install and start Ollama to use AI features.</p>
          ) : (
            <p>LLM service is disabled.</p>
          )}
        </div>

        <div className="mt-3">
          <button 
            className="btn btn-primary"
            onClick={() => setShowSetup(!showSetup)}
          >
            {showSetup ? 'Hide Setup Guide' : 'Show Setup Guide'}
          </button>
        </div>

        {showSetup && setupGuide && (
          <div className="card mt-3">
            <h3>Setup Guide</h3>
            <div className="mb-3">
              <h4>Quick Start</h4>
              <ol>
                {setupGuide.quick_start.map((step, index) => (
                  <li key={index}>{step}</li>
                ))}
              </ol>
            </div>
            
            <div className="mb-3">
              <h4>Recommended First Install</h4>
              <p><strong>Model:</strong> {setupGuide.recommended_first_install.model}</p>
              <p><strong>Reason:</strong> {setupGuide.recommended_first_install.reason}</p>
              <code>{setupGuide.recommended_first_install.command}</code>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">AI Query Assistant</h2>
            <p>Database: {databaseName}</p>
            <button 
              className="btn btn-secondary btn-sm mt-1"
              onClick={() => navigate(`/database/${databaseName}`)}
            >
              ← Back to Tables
            </button>
          </div>
          <div className="flex gap-2">
            <select
              className="form-input"
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              style={{ width: 'auto' }}
            >
              {availableModels.map((model) => (
                <option key={model.ollama_name} value={model.ollama_name}>
                  {model.name} ({model.size})
                </option>
              ))}
            </select>
            <button 
              className="btn btn-secondary btn-sm"
              onClick={() => navigate(`/database/${databaseName}/ai/models`)}
            >
              Manage Models
            </button>
          </div>
        </div>

        {error && <div className="error">{error}</div>}

        <div className="form-group">
          <label className="form-label">Ask a question about your data</label>
          <textarea
            className="form-input"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g., Show me all users who signed up last month"
            rows={3}
          />
        </div>

        <div className="flex gap-2 mb-3">
          <button 
            className="btn btn-primary"
            onClick={handleAskAI}
            disabled={loading || !question.trim()}
          >
            {loading ? 'Generating...' : 'Ask AI'}
          </button>
          <button 
            className="btn btn-secondary"
            onClick={() => setQuestion('')}
          >
            Clear
          </button>
        </div>

        <div className="mb-3">
          <h4>Sample Questions</h4>
          <div className="grid grid-2">
            {sampleQuestions.map((sample, index) => (
              <button
                key={index}
                className="btn btn-secondary btn-sm"
                onClick={() => setQuestion(sample)}
                style={{ textAlign: 'left' }}
              >
                {sample}
              </button>
            ))}
          </div>
        </div>

        {result && (
          <div className="card">
            <div className="card-header">
              <h3>Generated SQL</h3>
              <div className="flex gap-2">
                <span className="btn btn-success btn-sm">
                  Model: {result.model_used}
                </span>
                {!result.executed && (
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={executeGeneratedSQL}
                    disabled={loading}
                  >
                    Execute Query
                  </button>
                )}
              </div>
            </div>

            <div className="mb-2">
              <strong>Question:</strong> {result.natural_language}
            </div>

            <div className="mb-3">
              <strong>Generated SQL:</strong>
              <pre style={{ 
                backgroundColor: '#f8f9fa',
                padding: '1rem',
                borderRadius: '6px',
                fontFamily: 'Monaco, Menlo, Ubuntu Mono, monospace',
                fontSize: '0.9rem',
                overflow: 'auto'
              }}>
                {result.sql}
              </pre>
            </div>

            {result.executed && result.queryResult && (
              <div>
                <h4>Query Results</h4>
                {result.queryResult.success ? (
                  result.queryResult.data && result.queryResult.data.length > 0 ? (
                    <>
                      <div className="mb-2">
                        <strong>Rows returned:</strong> {result.queryResult.row_count}
                      </div>
                      <div className="table-container">
                        <table className="table">
                          <thead>
                            <tr>
                              {Object.keys(result.queryResult.data[0]).map((column) => (
                                <th key={column}>{column}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {result.queryResult.data.map((row, index) => (
                              <tr key={index}>
                                {Object.values(row).map((value, cellIndex) => (
                                  <td key={cellIndex}>
                                    {value === null || value === undefined ? (
                                      <span style={{ color: '#999', fontStyle: 'italic' }}>NULL</span>
                                    ) : (
                                      String(value)
                                    )}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  ) : (
                    <p>Query executed successfully but returned no rows.</p>
                  )
                ) : (
                  <div className="error">
                    <strong>Query Error:</strong> {result.queryResult.error}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {queryHistory.length > 0 && (
          <div className="mt-3">
            <h4>Recent AI Queries</h4>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Question</th>
                    <th>Model</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {queryHistory.map((item, index) => (
                    <tr key={index}>
                      <td>{item.timestamp}</td>
                      <td style={{ 
                        maxWidth: '300px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}>
                        {item.question}
                      </td>
                      <td>{item.model}</td>
                      <td>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => loadHistoryItem(item)}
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

export default AIQueryInterface;
