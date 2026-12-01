import { useState, useEffect } from "react";
import axios from "axios";

const API = "http://localhost:5000/api";

export default function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const headers = { Authorization: `Bearer ${localStorage.getItem("token")}` };
    axios
      .get(`${API}/alerts`, { headers })
      .then((res) => setAlerts(res.data))
      .catch((err) => setError(String(err)));
  }, []);

  return (
    <div className="main">
      <h1>Alerts</h1>

      <div className="panel">
        {error && <p className="error-text">{error}</p>}

        <div style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                <th>Time</th>
                <th>Type</th>
                <th>IP Address</th>
                <th>Severity</th>
                <th>Message</th>
              </tr>
            </thead>
            <tbody>
              {alerts.map((a) => (
                <tr key={a._id}>
                  <td>{new Date(a.created_at).toLocaleString()}</td>
                  <td>{a.alert_type}</td>
                  <td>{a.ip_address}</td>
                  <td>
                    <span className={`badge ${a.severity}`}>{a.severity}</span>
                  </td>
                  <td>{a.message}</td>
                </tr>
              ))}
              {alerts.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center" }}>
                    No alerts yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}