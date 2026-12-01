import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";

export default function AttackLineChart({ data }) {
  if (!data || data.length === 0) {
    return <p className="empty-chart">No data yet.</p>;
  }
  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#2a3448" />
        <XAxis dataKey="date" stroke="#8b93a7" fontSize={12} />
        <YAxis stroke="#8b93a7" fontSize={12} allowDecimals={false} />
        <Tooltip contentStyle={{ background: "#1c2436", border: "1px solid #2a3448" }} />
        <Line type="monotone" dataKey="count" stroke="#ef4444" strokeWidth={2} />
      </LineChart>
    </ResponsiveContainer>
  );
}