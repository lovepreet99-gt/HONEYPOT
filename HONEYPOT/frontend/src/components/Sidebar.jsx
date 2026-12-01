import { NavLink } from "react-router-dom";

export default function Sidebar() {
  function logout() {
    localStorage.removeItem("token");   // delete the login token
    window.location.href = "/login";    // go back to the login page
  }

  return (
    <div className="sidebar">
      <h1>🛡 Honeypot</h1>

      <nav>
        {/* NavLink = a link that doesn't reload the page.
            "end" on the first one stops it staying highlighted on every page. */}
        <NavLink to="/" end>Dashboard</NavLink>
        <NavLink to="/logs">Attack Logs</NavLink>
        <NavLink to="/alerts">Alerts</NavLink>
      </nav>

      <button className="logout-btn" onClick={logout}>Log out</button>
    </div>
  );
}