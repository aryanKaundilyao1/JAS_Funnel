export interface ApiSuccessResponse<T> {
  ok: true;
  data: T;
  requestId?: string;
  timestamp: string;
}

export interface ApiErrorDetail {
  code: string;
  message: string;
  details?: Record<string, string[]>;
}

export interface ApiErrorResponse {
  ok: false;
  error: ApiErrorDetail;
  requestId?: string;
  timestamp: string;
}

export type DatabaseHealthStatus = "unconfigured" | "connected" | "unavailable";

export interface HealthResponse {
  status: "ok";
  service: "jas-funnel";
  database: DatabaseHealthStatus;
  timestamp: string;
}
