import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import './pages/PurchasrOrders.css';
import './pages/Dashboard.css';
import './theme.css';
import './ui.css'; // keep this last

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);