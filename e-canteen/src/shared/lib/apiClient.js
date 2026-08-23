import { clearSession, getAuthToken } from "./authStorage";

const API_URL = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api`;
const DEFAULT_TIMEOUT_MS = 20_000;

class ApiError extends Error {
  constructor(message, details = {}, status = 0) {
    super(message);
    this.name = "ApiError";
    this.details = details;
    this.status = status;
  }
}

function buildHeaders(body, customHeaders = {}) {
  const token = getAuthToken();
  const isFormData = body instanceof FormData;

  return {
    ...(!isFormData &&
      body !== undefined && { "Content-Type": "application/json" }),
    ...(token && { Authorization: `Bearer ${token}` }),
    ...customHeaders,
  };
}

async function readResponse(response) {
  const contentType = response.headers.get("content-type") || "";
  return contentType.includes("application/json")
    ? response.json()
    : response.text();
}

async function request(endpoint, options = {}) {
  const {
    body,
    headers,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    ...fetchOptions
  } = options;
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);
  const isFormData = body instanceof FormData;

  try {
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...fetchOptions,
      headers: buildHeaders(body, headers),
      body: body && !isFormData ? JSON.stringify(body) : body,
      signal: controller.signal,
    });
    const data = await readResponse(response);

    if (response.status === 401 && getAuthToken()) {
      clearSession();
      window.location.assign("/login");
    }

    if (!response.ok) {
      const message =
        data?.error ||
        data?.message ||
        `Request failed with status ${response.status}`;
      throw new ApiError(message, data, response.status);
    }

    return data;
  } catch (error) {
    if (error.name === "AbortError") {
      throw new ApiError(
        "The server took too long to respond. Please try again.",
      );
    }

    if (error instanceof ApiError) {
      throw error;
    }

    throw new ApiError(
      "Cannot reach the server. Make sure the backend is running.",
    );
  } finally {
    window.clearTimeout(timeout);
  }
}

export function responseData(response) {
  return response?.data ?? response;
}

export const apiClient = {
  get: (endpoint, options) => request(endpoint, options),
  post: (endpoint, body, options) =>
    request(endpoint, { ...options, method: "POST", body }),
  put: (endpoint, body, options) =>
    request(endpoint, { ...options, method: "PUT", body }),
  patch: (endpoint, body, options) =>
    request(endpoint, { ...options, method: "PATCH", body }),
  delete: (endpoint, options) =>
    request(endpoint, { ...options, method: "DELETE" }),
};
