import { useState, useEffect } from "react";
import axios from "axios";
import AttackLineChart from "../charts/AttackLineChart";
import AttackBarChart from "../charts/AttackBarChart";
import AttackPieChart from "../charts/AttackPieChart";
import ExportPdfButton from "../components/ExportPdfButton";

const API = "http://localhost:5000/api";

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [recent, setRecent] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    function load() {
      const token = localStorage.getItem("token");
      const headers = { Authorization: `Bearer ${token}` };

      Promise.all([
        axios.get(`${API}/stats/summary`, { headers }),
        axios.get(`${API}/stats/timeline?days=14`, { headers }),
        axios.get(`${API}/attacks/recent?limit=10`, { headers }),
      ])
        .then(([s, t, r]) => {
          setSummary(s.data);
          setTimeline(t.data);
          setRecent(r.data);
          setError("");
        })
        .catch((err) => {
          if (err.response && err.response.status === 401) {
            // token rejected: sign out and go to the login page
            localStorage.removeItem("token");
            window.location.href = "/login";
          } else if (err.response) {
            setError(`Backend answered ${err.response.status}: ${JSON.stringify(err.response.data)}`);
          } else {
            setError(`Cannot reach ${API} (${err.message}). Is Flask running?`);
          }
        });
    }

    load();
    const id = setInterval(load, 5000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="main">
      <h1>Dashboard</h1>

      {error && <p className="error-text">{error}</p>}
      {!summary && !error && <p>Loading...</p>}

      {summary && (
        <>
          <div className="stat-grid">
            <div className="stat-card">
              <div className="stat-label">Total attacks</div>
              <div className="stat-value">{summary.total_attacks}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Today's attacks</div>
              <div className="stat-value">{summary.today_attacks}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Unique IPs</div>
              <div className="stat-value">{summary.unique_ips}</div>
            </div>
          </div>

          <div className="panel">
            <h2>Attack timeline, last 14 days</h2>
            <AttackLineChart data={timeline} />
          </div>

          <div className="charts-row">
            <div className="panel">
              <h2>Attacks by service</h2>
              <AttackPieChart data={summary.by_service} nameKey="service" />
            </div>
            <div className="panel">
              <h2>Top attacking IPs</h2>
              <AttackBarChart data={summary.top_ips} labelKey="ip" color="#3b82f6" />
            </div>
          </div>

          <div className="charts-row">
            <div className="panel">
              <h2>Most common usernames</h2>
              <AttackBarChart data={summary.top_usernames} labelKey="username" color="#f59e0b" />
            </div>
            <div className="panel">
              <h2>Most common passwords</h2>
              <AttackBarChart data={summary.top_passwords} labelKey="password" color="#22c55e" />
            </div>
          </div>

         
      
      
    
          <div className="panel">
            <h2>Recent activity</h2>
            <div style={{ overflowX: "auto" }}>
              <table>
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>IP address</th>
                    <th>Username</th>
                    <th>Password</th>
                    <th>Service</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((a) => (
                    <tr key={a._id}>
                      <td>{new Date(a.timestamp).toLocaleString()}</td>
                      <td>{a.ip_address}</td>
                      <td>{a.username}</td>
                      <td>{a.password}</td>
                      <td>{a.service}</td>
                    </tr>
                  ))}
                  {recent.length === 0 && (
                    <tr>
                      <td colSpan={5} style={{ textAlign: "center" }}>
                        No attacks recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}