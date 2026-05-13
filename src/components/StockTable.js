import React, { useState, useEffect } from 'react';
import { fetchIndicesList } from '../services/api';
import ExportButton from './ExportButton';
import '../styles/darkTheme.css';

const StockTable = ({ timeframe, liveData }) => {
  const [indices, setIndices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // The new backend endpoint doesn't require a timeframe parameter
    const loadData = async () => {
      try {
        setLoading(true);
        const data = await fetchIndicesList();
        if (data.status === 'success') {
          setIndices(data.data);
        } else {
          setError('Failed to load indices data.');
        }
      } catch (err) {
        setError('Failed to connect to the server. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
    // Refresh the list every 60 seconds (though live prices update instantly)
    const interval = setInterval(loadData, 60000);
    return () => clearInterval(interval);
  }, []);

  // Helper to extract the live price from the WebSocket data
  const getLivePrice = (symbol) => {
    if (!liveData) return null;
    
    // The Python backend injects "stock_name" into the live feed which matches our DB symbol
    const liveItem = Object.values(liveData).find(
      (data) => data.stock_name === symbol
    );

    if (liveItem && liveItem.last_traded_price) {
      // Angel One SmartAPI usually sends price as an integer (Price * 100)
      return liveItem.last_traded_price / 100;
    }
    return null;
  };

  const formatPrice = (price) => {
    return price ? `₹${price.toFixed(2)}` : 'Waiting for tick...';
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading market indices...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-container">
        <p className="error-message">{error}</p>
        <button onClick={() => window.location.reload()} className="retry-button">Retry</button>
      </div>
    );
  }

  return (
    <div className="stock-table-container">
      <div className="table-header">
        <h2>Market Indices (Live)</h2>
        <div className="table-controls">
          <ExportButton data={indices} timeframe={timeframe} />
        </div>
      </div>

      <div className="stats-summary">
        <div className="stat-card">
          <span className="stat-label">Total Indices Tracked</span>
          <span className="stat-value">{indices.length}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Live Feed Status</span>
          <span className={`stat-value ${Object.keys(liveData || {}).length > 0 ? 'active-count' : 'inactive-count'}`}>
            {Object.keys(liveData || {}).length > 0 ? 'CONNECTED' : 'WAITING'}
          </span>
        </div>
      </div>

      <div className="table-wrapper">
        <table className="stock-table">
          <thead>
            <tr>
              <th>Index Symbol</th>
              <th>Index Name</th>
              <th>Live Price (LTP)</th>
            </tr>
          </thead>
          <tbody>
            {indices.map((item) => {
              const livePrice = getLivePrice(item.symbol);
              
              return (
                <tr key={item.symbol} className="active-row">
                  <td className="index-name">
                    {item.symbol}
                  </td>
                  <td>{item.name}</td>
                  <td className={livePrice ? 'price-positive' : ''}>
                    {formatPrice(livePrice)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default StockTable;