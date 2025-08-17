import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import DatabaseExplorer from './components/DatabaseExplorer';
import TableExplorer from './components/TableExplorer';
import DataViewer from './components/DataViewer';
import QueryRunner from './components/QueryRunner';
import SchemaViewer from './components/SchemaViewer';
import AIQueryInterface from './components/AIQueryInterface';
import ModelManager from './components/ModelManager';
import './styles/App.css';

const Header = () => {
  return (
    <header className="header">
      <h1>PostgreSQL Data Explorer</h1>
      <p>Modern database management and exploration interface</p>
    </header>
  );
};

const Navigation = () => {
  const location = useLocation();
  
  const isActive = (path) => {
    if (path === '/' && location.pathname === '/') return true;
    if (path !== '/' && location.pathname.startsWith(path)) return true;
    return false;
  };

  const getBreadcrumbs = () => {
    const pathParts = location.pathname.split('/').filter(Boolean);
    const breadcrumbs = [];
    
    if (pathParts.length === 0) {
      return null;
    }
    
    if (pathParts[0] === 'database' && pathParts[1]) {
      const dbName = decodeURIComponent(pathParts[1]);
      breadcrumbs.push({ label: dbName, path: `/database/${pathParts[1]}` });
      
      if (pathParts[2] === 'table' && pathParts[3]) {
        const tableName = decodeURIComponent(pathParts[3]);
        breadcrumbs.push({ label: tableName, path: `/database/${pathParts[1]}/table/${pathParts[3]}` });
        
        if (pathParts[4] === 'schema') {
          breadcrumbs.push({ label: 'Schema', path: null });
        }
      } else if (pathParts[2] === 'query') {
        breadcrumbs.push({ label: 'Query Runner', path: null });
      } else if (pathParts[2] === 'ai') {
        if (pathParts[3] === 'models') {
          breadcrumbs.push({ label: 'AI Assistant', path: `/database/${pathParts[1]}/ai` });
          breadcrumbs.push({ label: 'Model Manager', path: null });
        } else {
          breadcrumbs.push({ label: 'AI Assistant', path: null });
        }
      }
    }
    
    return breadcrumbs;
  };

  const breadcrumbs = getBreadcrumbs();

  return (
    <nav className="nav">
      <Link 
        to="/" 
        className={`nav-link ${isActive('/') ? 'active' : ''}`}
        title="Go to Databases"
      >
        🏠 Databases
      </Link>
      
      {breadcrumbs && breadcrumbs.length > 0 && (
        <div className="breadcrumb-container">
          {breadcrumbs.map((crumb, index) => (
            <span key={index} className="breadcrumb-item">
              <span className="breadcrumb-separator">→</span>
              {crumb.path ? (
                <Link to={crumb.path} className="breadcrumb-link">
                  {crumb.label}
                </Link>
              ) : (
                <span className="breadcrumb-current">{crumb.label}</span>
              )}
            </span>
          ))}
        </div>
      )}
      
      {/* Quick Actions */}
      {location.pathname.includes('/database/') && !location.pathname.includes('/table/') && (
        <div className="nav-actions">
          <Link 
            to={`${location.pathname}/query`}
            className="nav-link nav-action"
            title="Query Runner"
          >
            📝 Query
          </Link>
          <Link 
            to={`${location.pathname}/ai`}
            className="nav-link nav-action"
            title="AI Assistant"
          >
            🤖 AI Assistant
          </Link>
        </div>
      )}
    </nav>
  );
};

const App = () => {
  return (
    <Router>
      <div className="app">
        <Header />
        <Navigation />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<DatabaseExplorer />} />
            <Route path="/database/:databaseName" element={<TableExplorer />} />
            <Route path="/database/:databaseName/table/:tableName" element={<DataViewer />} />
            <Route path="/database/:databaseName/table/:tableName/schema" element={<SchemaViewer />} />
            <Route path="/database/:databaseName/query" element={<QueryRunner />} />
            <Route path="/database/:databaseName/ai" element={<AIQueryInterface />} />
            <Route path="/database/:databaseName/ai/models" element={<ModelManager />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
};

export default App;
