import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts";

const COLORS = ["#ef4444", "#3b82f6", "#f59e0b", "#22c55e", "#a855f7"];

export default function AttackPieChart({ data, nameKey }) {
  if (!data || data.length === 0) {
    return <p className="empty-chart">No data yet.</p>;
  }
  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie data={data} dataKey="count" nameKey={nameKey} innerRadius={55} outerRadius={90}>
          {data.map((_, i) => (
            <Cell key={i} fill={COLORS[i % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip contentStyle={{ background: "#1c2436", border: "1px solid #2a3448" }} />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}