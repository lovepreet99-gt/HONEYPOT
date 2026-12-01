import axios from "axios";

const client = axios.create({
  baseURL: "http://localhost:5000/api",
});

// Automatically attach the login token to every request
client.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const getSummary = () =>
  client.get("/stats/summary").then((res) => res.data);

export const getTimeline = (days = 14) =>
  client.get(`/stats/timeline?days=${days}`).then((res) => res.data);

export const getRecentAttacks = (limit = 15) =>
  client.get(`/attacks/recent?limit=${limit}`).then((res) => res.data);

export default client;