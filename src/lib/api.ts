import axios from "axios";

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "https://linked-posts.routemisr.com";

export const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  if (typeof window === "undefined" || config.headers.token) {
    return config;
  }

  const token = localStorage.getItem("token");
  if (token) {
    config.headers.token = token;
  }

  return config;
});

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<{ error?: string; message?: string }>(error)) {
    const data = error.response?.data;
    if (typeof data?.error === "string" && data.error) {
      return data.error;
    }
    if (typeof data?.message === "string" && data.message) {
      return data.message;
    }
    if (error.message) {
      return error.message;
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}
