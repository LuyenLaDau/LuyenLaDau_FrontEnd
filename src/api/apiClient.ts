import axios from "axios";

/**
 * Core Axios instance configured for the backend API.
 *
 * Backend base URL: http://localhost:8080
 * Auth endpoints:       /auth/...            (no /api prefix)
 * Submission endpoints: /api/submissions/...
 */
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8080",
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

export default apiClient;
