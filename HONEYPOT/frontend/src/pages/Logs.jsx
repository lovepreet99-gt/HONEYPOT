import { useState, useEffect } from "react";
import axios from "axios";
import ExportPdfButton from "../components/ExportPdfButton";

const API = "http://localhost:5000/api";
const PAGE_SIZE = 15;

export default function Logs() {
  const [ip, setIp] = useState("");
  const [username, setUsername] = useState("");
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");

  function load(p) {
    const headers = { Authorization: `Bearer ${localStorage.getItem("token")}` };
    axios
      .get(`${API}/attacks/search`, {
        headers,
        params: { ip, username, page: p, page_size: PAGE_SIZE },
      })
      .then((res) => {
        setRows(res.data.results);
        setTotal(res.data.total);
        setError("");
      })
      .catch((err) => setError(String(err)));
  }

  useEffect(() => {
    load(page);
  }, [page]);

  function handleSearch() {
    setPage(1);
    load(1);
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="main">
      <h1>Attack Logs</h1>

      <div className="panel">
        <div className="filters">
          <input
            placeholder="Filter by IP"
            value={ip}
            onChange={(e) => setIp(e.target.value)}
          />
          <input
            placeholder="Filter by username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <button onClick={handleSearch}>Search</button>
          <ExportPdfButton />
        </div>

        {error && <p className="error-text">{error}</p>}

        <div style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                <th>Time</th>
                <th>IP Address</th>
                <th>Username</th>
                <th>Password</th>
                <th>Service</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a._id}>
                  <td>{new Date(a.timestamp).toLocaleString()}</td>
                  <td>{a.ip_address}</td>
                  <td>{a.username}</td>
                  <td>{a.password}</td>
                  <td>{a.service}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center" }}>
                    No records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="pager">
          <span>{total} records, page {page} of {totalPages}</span>
          <div>
            <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button>
            <button disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </div>
      </div>
    </div>
  );
}