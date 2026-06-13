import axios from "axios";

// Use the current host IP so mobile phones on the same network can access the backend
export const backendHost = window.location.hostname; // e.g. "localhost" or "192.168.x.x"
export const BASE_URL = `http://${backendHost}:5000`;

const API = axios.create({
  baseURL: `${BASE_URL}/api`
});

export default API;