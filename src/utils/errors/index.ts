export type ErrorCode =
  | "BAD_REQUEST"
  | "VALIDATION_ERROR"
  | "NOT_FOUND"
  | "CONFLICT"
  | "INTERNAL_ERROR";

interface Error {
  status: number;
  message: string;
  details?: unknown;
}

const errorMap: Record<ErrorCode, Error> = {
  BAD_REQUEST: { status: 400, message: "Bad request" },
  VALIDATION_ERROR: { status: 400, message: "Validation failed" },
  NOT_FOUND: { status: 404, message: "Resource not found" },
  CONFLICT: { status: 409, message: "Conflict" },
  INTERNAL_ERROR: { status: 500, message: "Internal server error" },
};

export const errorFactory = (code: ErrorCode, details?: unknown) => {
  const error = errorMap[code];
  error.details = details;

  return error;
};
