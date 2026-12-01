import { useState } from "react";
import axios from "axios";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

const API = "http://localhost:5000/api";

const clean = (v, max = 40) =>
  String(v ?? "-").replace(/[^\x20-\x7E]/g, "?").slice(0, max);

const pickRows = (d) =>
  Array.isArray(d) ? d : d?.results || d?.data || d?.items || d?.attacks || [];

export default function ExportPdfButton() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function fetchAll() {
    const headers = { Authorization: `Bearer ${localStorage.getItem("token")}` };
    const pageSize = 100;
    let page = 1;
    let all = [];
    let total = Infinity;

    while (all.length < total && page <= 20) {
      const res = await axios.get(`${API}/attacks/search`, {
        headers,
        params: { page, page_size: pageSize },
      });
      const rows = pickRows(res.data);
      total = res.data?.total ?? rows.length;
      all = all.concat(rows);
      if (rows.length < pageSize) break;
      page += 1;
    }
    return { rows: all, total: Number.isFinite(total) ? total : all.length };
  }

  async function handleExport() {
    setBusy(true);
    setMessage("");
    try {
      const { rows, total } = await fetchAll();

      if (rows.length === 0) {
        setMessage("No attack records to export.");
        return;
      }

      const doc = new jsPDF({ orientation: "landscape" });
      doc.setFontSize(16);
      doc.text("Attack Logs report", 14, 16);
      doc.setFontSize(10);
      doc.text(
        `Generated ${new Date().toLocaleString()}. ${rows.length} of ${total} records.`,
        14,
        23
      );

      autoTable(doc, {
        startY: 28,
        head: [["#", "Time", "IP address", "Username", "Password", "Service"]],
        body: rows.map((a, i) => {
          const t = a.timestamp || a.created_at || a.time;
          return [
            i + 1,
            t ? new Date(t).toLocaleString() : "-",
            clean(a.ip_address ?? a.ip),
            clean(a.username ?? a.user),
            clean(a.password ?? a.pass),
            clean(a.service ?? a.protocol, 12),
          ];
        }),
        styles: { fontSize: 8, cellPadding: 2 },
        headStyles: { fillColor: [30, 41, 59] },
        alternateRowStyles: { fillColor: [241, 245, 249] },
      });

      doc.save("attack_logs.pdf");
    } catch (err) {
      console.error("PDF export error:", err);
      const status = err?.response?.status;
      const detail =
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        err?.message;
      setMessage(`Export failed${status ? ` (${status})` : ""}: ${JSON.stringify(detail)}`);
    } finally {
      setBusy(false);
    }
  }

    return (
    <>
      <button
        onClick={handleExport}
        disabled={busy}
        style={{
          background: "#3b82f6",
          color: "#fff",
          border: "none",
          padding: "9px 16px",
          borderRadius: 8,
          marginLeft: 8,
          cursor: busy ? "wait" : "pointer",
        }}
      >
        {busy ? "Preparing PDF..." : "Export PDF"}
      </button>
      {message && <span className="error-text" style={{ marginLeft: 8 }}>{message}</span>}
    </>
  );

}