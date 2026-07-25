const errorSchema = (code: string, message: string) => ({
  type: "object",
  properties: {
    status: { type: "integer", example: 0 },
    code: { type: "string", example: code },
    message: { type: "string", example: message },
    details: { type: "object", nullable: true },
  },
});

const openapi = {
  openapi: "3.0.3",
  info: {
    title: "Inventory Reservation API",
    version: "1.0.0",
    description:
      "A backend API for a fictitious store that lets customers place time-limited " +
      "reservations on item inventory, then confirm, cancel, or let them expire.",
  },
  servers: [{ url: "/" }],
  tags: [
    { name: "Health" },
    { name: "Items" },
    { name: "Reservations" },
    { name: "Maintenance" },
  ],
  paths: {
    "/health": {
      get: {
        tags: ["Health"],
        summary: "Liveness check",
        responses: {
          200: {
            description: "Service is up",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { message: { type: "string", example: "OK" } },
                },
              },
            },
          },
        },
      },
    },
    "/health/db": {
      get: {
        tags: ["Health"],
        summary: "Database connectivity check",
        responses: {
          200: {
            description: "Database connectivity status",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    isDbConnected: { type: "boolean" },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/v1/items": {
      post: {
        tags: ["Items"],
        summary: "Create an item",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/CreateItemInput" },
            },
          },
        },
        responses: {
          201: {
            description: "Item created",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Item" },
              },
            },
          },
          422: {
            description: "Validation failed",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ValidationError" },
              },
            },
          },
        },
      },
    },
    "/v1/items/{id}": {
      get: {
        tags: ["Items"],
        summary: "Get item status",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string", format: "uuid" },
          },
        ],
        responses: {
          200: {
            description: "Item found",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Item" },
              },
            },
          },
          404: {
            description: "Item not found",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ItemNotFoundError" },
              },
            },
          },
          422: {
            description: "Validation failed (id is not a valid uuid)",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ValidationError" },
              },
            },
          },
        },
      },
    },
    "/v1/reservations": {
      post: {
        tags: ["Reservations"],
        summary: "Create a reservation (temporary hold)",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/CreateReservationInput" },
            },
          },
        },
        responses: {
          201: {
            description: "Reservation created (status PENDING)",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Reservation" },
              },
            },
          },
          409: {
            description: "Insufficient available quantity for this item",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/InsufficientQuantityError",
                },
              },
            },
          },
          422: {
            description: "Validation failed",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ValidationError" },
              },
            },
          },
        },
      },
    },
    "/v1/reservations/{id}/confirm": {
      post: {
        tags: ["Reservations"],
        summary: "Confirm a pending reservation",
        description:
          "Permanently deducts the reserved quantity from availability. " +
          "Only reservations currently in PENDING status and not yet expired can be confirmed.",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string", format: "uuid" },
          },
        ],
        responses: {
          201: {
            description: "Reservation confirmed",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Reservation" },
              },
            },
          },
          409: {
            description:
              "Reservation is not PENDING (already CONFIRMED/CANCELLED/EXPIRED), or has passed its expires_at",
            content: {
              "application/json": {
                schema: {
                  oneOf: [
                    {
                      $ref: "#/components/schemas/NonPendingReservationError",
                    },
                    {
                      $ref: "#/components/schemas/ExpiredReservationError",
                    },
                  ],
                },
              },
            },
          },
          422: {
            description: "Validation failed (id is not a valid uuid)",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ValidationError" },
              },
            },
          },
        },
      },
    },
    "/v1/reservations/{id}/cancel": {
      post: {
        tags: ["Reservations"],
        summary: "Cancel a pending reservation",
        description:
          "Releases the held quantity back to availability. " +
          "Only reservations currently in PENDING status and not yet expired can be cancelled.",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string", format: "uuid" },
          },
        ],
        responses: {
          201: {
            description: "Reservation cancelled",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Reservation" },
              },
            },
          },
          409: {
            description:
              "Reservation is not PENDING (already CONFIRMED/CANCELLED/EXPIRED), or has passed its expires_at",
            content: {
              "application/json": {
                schema: {
                  oneOf: [
                    {
                      $ref: "#/components/schemas/NonPendingReservationError",
                    },
                    {
                      $ref: "#/components/schemas/ExpiredReservationError",
                    },
                  ],
                },
              },
            },
          },
          422: {
            description: "Validation failed (id is not a valid uuid)",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ValidationError" },
              },
            },
          },
        },
      },
    },
    "/v1/maintenance/expire-reservations": {
      post: {
        tags: ["Maintenance"],
        summary: "Expire stale pending reservations",
        description:
          "Marks every PENDING reservation whose expires_at has passed as EXPIRED, and " +
          "releases its held quantity back to availability. Intended to be triggered by a " +
          "scheduler/cron; returns the list of reservations it expired.",
        responses: {
          200: {
            description: "Reservations that were expired by this call",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/ExpiredReservation" },
                },
              },
            },
          },
        },
      },
    },
  },
  components: {
    schemas: {
      CreateItemInput: {
        type: "object",
        required: ["name", "initial_quantity"],
        properties: {
          name: { type: "string", minLength: 1, example: "White T-Shirt" },
          initial_quantity: { type: "integer", minimum: 1, example: 5 },
        },
      },
      Item: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          name: { type: "string" },
          quantity_total: {
            type: "integer",
            description: "Total quantity the item was created with",
          },
          quantity_available: {
            type: "integer",
            description: "Quantity currently free to be reserved or confirmed",
          },
          quantity_held: {
            type: "integer",
            description: "Quantity currently held in active (PENDING) reservations",
          },
          quantity_confirmed: {
            type: "integer",
            description: "Quantity permanently deducted via confirmed reservations",
          },
          created_at: { type: "string", format: "date-time" },
        },
      },
      CreateReservationInput: {
        type: "object",
        required: ["item_id", "customer_id", "quantity"],
        properties: {
          item_id: { type: "string", format: "uuid" },
          customer_id: { type: "string" },
          quantity: { type: "integer", minimum: 1, example: 1 },
        },
      },
      Reservation: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          item_id: { type: "string", format: "uuid" },
          customer_id: { type: "string" },
          quantity: { type: "integer" },
          status: {
            type: "string",
            enum: ["PENDING", "CONFIRMED", "CANCELLED", "EXPIRED"],
          },
          created_at: { type: "string", format: "date-time" },
          expires_at: { type: "string", format: "date-time" },
          confirmed_at: {
            type: "string",
            format: "date-time",
            nullable: true,
          },
          cancelled_at: {
            type: "string",
            format: "date-time",
            nullable: true,
          },
        },
      },
      ExpiredReservation: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          item_id: { type: "string", format: "uuid" },
          quantity: { type: "integer" },
        },
      },
      ValidationError: errorSchema("VALIDATION_ERROR", "Validation failed"),
      ItemNotFoundError: errorSchema("ITEM_NOT_FOUND", "Item not found"),
      InsufficientQuantityError: errorSchema(
        "INSUFFICIENT_QUANTITY",
        "There is not enough quantity available for this item",
      ),
      NonPendingReservationError: errorSchema(
        "INVALID_OPERATION_ON_NON_PENDING_RESERVATION",
        "Detected an update on a non-pending reservation. Only pending reservations can be confirmed",
      ),
      ExpiredReservationError: errorSchema(
        "INVALID_OPERATION_ON_EXPIRED_RESERVATION",
        "Detected an update on an expired reservation. Only non-expired reservations can be confirmed.",
      ),
    },
  },
};

export default openapi;
