import type { ApiErrorResponse, FieldErrors } from "../types";

export class ApiError extends Error {
  readonly status: number;
  readonly message: string;
  readonly fieldErrors?: FieldErrors;

  constructor(status: number, message: string, fieldErrors?: FieldErrors) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.message = message;
    this.fieldErrors = fieldErrors;
  }
}

export function isApiError(err: unknown): err is ApiError {
  return err instanceof ApiError;
}

export function parseApiError(err: unknown): ApiError {
  if (err instanceof ApiError) return err;
  if (err && typeof err === "object" && "status" in err) {
    const e = err as ApiErrorResponse;
    return new ApiError(e.status, e.message, e.fieldErrors);
  }
  return new ApiError(500, "Terjadi kesalahan tak terduga");
}