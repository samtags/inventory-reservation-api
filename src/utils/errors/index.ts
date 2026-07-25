export type ErrorCode =
  | "BAD_REQUEST"
  | "VALIDATION_ERROR"
  | "NOT_FOUND"
  | "CONFLICT"
  | "INTERNAL_ERROR"
  | "INVALID_QUANTITY_SUM"
  | "ITEM_NOT_FOUND"
  | "INSUFFICIENT_QUANTITY"
  | "ITEM_QUANTITY_UPDATE_FAILED";

interface Error {
  status: number;
  code: ErrorCode;
  message: string;
  details?: unknown;
}

const errorMap: Record<ErrorCode, Error> = {
  BAD_REQUEST: { status: 400, code: "BAD_REQUEST", message: "Bad request" },
  VALIDATION_ERROR: {
    status: 400,
    code: "VALIDATION_ERROR",
    message: "Validation failed",
  },
  NOT_FOUND: { status: 404, code: "NOT_FOUND", message: "Resource not found" },
  CONFLICT: { status: 409, code: "CONFLICT", message: "Conflict" },
  INTERNAL_ERROR: {
    status: 500,
    code: "INTERNAL_ERROR",
    message: "Internal server error",
  },
  INVALID_QUANTITY_SUM: {
    status: 500,
    code: "INVALID_QUANTITY_SUM",
    message:
      "Invalid quantity sum. The sum of the quantities is not equal to the initial quantity",
  },
  ITEM_NOT_FOUND: {
    status: 404,
    code: "ITEM_NOT_FOUND",
    message: "Item not found",
  },
  INSUFFICIENT_QUANTITY: {
    status: 409,
    code: "INSUFFICIENT_QUANTITY",
    message: "There is not enough quantity available for this item",
  },
  ITEM_QUANTITY_UPDATE_FAILED: {
    status: 500,
    code: "ITEM_QUANTITY_UPDATE_FAILED",
    message: "Failed to update the item quantity.",
  },
};

export const errorFactory = (code: ErrorCode, details?: unknown) => {
  const error = errorMap[code];
  error.details = details || null;

  return error;
};
