export type ErrorCode =
  | "BAD_REQUEST"
  | "VALIDATION_ERROR"
  | "NOT_FOUND"
  | "CONFLICT"
  | "INTERNAL_ERROR"
  | "INVALID_QUANTITY_SUM"
  | "ITEM_NOT_FOUND"
  | "INSUFFICIENT_QUANTITY"
  | "ITEM_QUANTITY_UPDATE_FAILED_ON_CREATE"
  | "INVALID_OPERATION_ON_NON_PENDING_RESERVATION"
  | "INVALID_OPERATION_ON_EXPIRED_RESERVATION"
  | "ITEM_QUANTITY_UPDATE_FAILED_ON_CONFIRM"
  | "ITEM_QUANTITY_UPDATE_FAILED_ON_EXPIRE";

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
    status: 409,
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
  ITEM_QUANTITY_UPDATE_FAILED_ON_CREATE: {
    status: 409,
    code: "ITEM_QUANTITY_UPDATE_FAILED_ON_CREATE",
    message: "Failed to update the item quantity on create.",
  },
  INVALID_OPERATION_ON_NON_PENDING_RESERVATION: {
    status: 409,
    code: "INVALID_OPERATION_ON_NON_PENDING_RESERVATION",
    message:
      "Detected an update on a non-pending reservation. Only pending reservations can be confirmed",
  },
  INVALID_OPERATION_ON_EXPIRED_RESERVATION: {
    status: 409,
    code: "INVALID_OPERATION_ON_EXPIRED_RESERVATION",
    message:
      "Detected an update on an expired reservation. Only non-expired reservations can be confirmed.",
  },
  ITEM_QUANTITY_UPDATE_FAILED_ON_CONFIRM: {
    status: 409,
    code: "ITEM_QUANTITY_UPDATE_FAILED_ON_CONFIRM",
    message: "Failed to update the item quantity on confirm.",
  },
  ITEM_QUANTITY_UPDATE_FAILED_ON_EXPIRE: {
    status: 409,
    code: "ITEM_QUANTITY_UPDATE_FAILED_ON_EXPIRE",
    message: "Failed to update the item quantity on expire.",
  },
};

export const errorFactory = (code: ErrorCode, details?: unknown) => {
  const error = errorMap[code];
  error.details = details || null;

  return error;
};
