import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";

export default function AttackBarChart({ data, labelKey, color = "#3b82f6" }) {
  if (!data || data.length === 0) {
    return <p className="empty-chart">No data yet.</p>;
  }
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} layout="vertical" margin={{ left: 10 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#2a3448" />
        <XAxis type="number" stroke="#8b93a7" fontSize={12} allowDecimals={false} />
        <YAxis type="category" dataKey={labelKey} stroke="#8b93a7" fontSize={12} width={110} />
        <Tooltip contentStyle={{ background: "#1c2436", border: "1px solid #2a3448" }} />
        <Bar dataKey="count" fill={color} radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}