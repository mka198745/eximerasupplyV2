import { REQUEST_TYPES } from "../shared/inspectionRequests";
/** Versioned, proposed local boundary contract. No fictional remote server. */
const id = { type: "string", minLength: 1, maxLength: 100 };
const eventData = {
  type: "object",
  additionalProperties: false,
  required: [
    "request_date",
    "commodity_name",
    "scope_summary",
    "service_keys",
    "location_country",
    "location_city",
  ],
  properties: {
    request_date: { type: "string", format: "date" },
    commodity_name: { type: "string", minLength: 1, maxLength: 500 },
    scope_summary: { type: "string", minLength: 1, maxLength: 4000 },
    service_keys: {
      type: "array",
      minItems: 1,
      maxItems: 23,
      items: { type: "string" },
    },
    location_country: { type: "string", minLength: 1, maxLength: 500 },
    location_city: { type: "string", minLength: 1, maxLength: 500 },
    location_name: { type: "string", maxLength: 500 },
    planned_date: { type: "string", format: "date" },
    quote_deadline: { type: "string", format: "date" },
    report_due_date: { type: "string", format: "date" },
    priority: { enum: ["low", "normal", "high", "urgent"] },
    request_type: { enum: Object.keys(REQUEST_TYPES) },
    report_language: { type: "string", maxLength: 30 },
    report_format: { enum: ["pdf", "pdf_excel", "other"] },
    ...Object.fromEntries(
      [
        "sample_required",
        "test_required",
        "photo_required",
        "video_required",
      ].map((k) => [
        k,
        { oneOf: [{ type: "boolean" }, { type: "integer", enum: [0, 1] }] },
      ]),
    ),
  },
};
const nullableString = { type: ["string", "null"] };
const objectSchema = (
  required: string[],
  properties: Record<string, unknown>,
) => ({ type: "object", additionalProperties: false, required, properties });
const dataSchemas = {
  RequestSnapshot: objectSchema(
    ["id", "request_no", "status", "service_keys", "commodity_name"],
    {
      id,
      request_no: nullableString,
      status: { enum: ["draft", "sent", "cancelled"] },
      ...Object.fromEntries(
        Object.entries(eventData.properties).map(([k, v]) => [
          k,
          k === "service_keys" ? v : { anyOf: [v, { type: "null" }] },
        ]),
      ),
    },
  ),
  QuoteSnapshot: objectSchema(
    [
      "id",
      "quote_no",
      "request_id",
      "company_id",
      "status",
      "revision",
      "currency",
      "total_fee",
      "items",
    ],
    {
      id,
      quote_no: nullableString,
      request_id: id,
      company_id: id,
      status: { type: "string" },
      revision: { type: "integer", minimum: 0 },
      currency: { enum: ["USD", "EUR", "TRY", "GBP"] },
      total_fee: {
        type: "integer",
        minimum: 0,
        description:
          "Minor units; immutable submitted version, not private current draft",
      },
      valid_until: nullableString,
      items: {
        type: "array",
        maxItems: 60,
        items: objectSchema(
          ["fee_type", "description", "quantity", "unit_price", "amount"],
          {
            fee_type: { type: "string" },
            description: { type: "string" },
            quantity: { type: "integer" },
            unit_price: { type: "integer", minimum: 0 },
            amount: { type: "integer", minimum: 0 },
          },
        ),
      },
    },
  ),
  WorkOrderSnapshot: objectSchema(
    [
      "id",
      "wo_no",
      "request_id",
      "company_id",
      "status",
      "edit_version",
      "scope",
    ],
    {
      id,
      wo_no: nullableString,
      request_id: id,
      company_id: id,
      status: { type: "string" },
      edit_version: { type: "integer", minimum: 0 },
      report_due_date: nullableString,
      sample_required: { enum: [0, 1] },
      scope: { type: "array", maxItems: 500, items: { type: "string" } },
    },
  ),
  OperationSnapshot: objectSchema(
    ["id", "work_order_id", "status", "work_order_edit_version"],
    {
      id,
      work_order_id: id,
      status: { type: "string" },
      work_order_edit_version: { type: "integer", minimum: 0 },
      ...Object.fromEntries(
        [
          "op_no",
          "starts_at",
          "ends_at",
          "actual_started_at",
          "actual_ended_at",
          "location_name",
          "updated_at",
        ].map((k) => [k, nullableString]),
      ),
    },
  ),
  DocumentReference: objectSchema(
    ["id", "kind", "sha256", "file_size", "download_path"],
    {
      id,
      kind: { enum: ["submitted", "approved"] },
      sha256: { type: "string", pattern: "^[a-f0-9]{64}$" },
      file_size: { type: "integer", minimum: 1 },
      download_path: {
        type: "string",
        pattern: "^/api/inspection/integration/v1/reports/",
        description:
          "Local authenticated machine route, not public URL or presumed remote endpoint",
      },
    },
  ),
  ReportSnapshot: objectSchema(
    [
      "id",
      "report_no",
      "work_order_id",
      "company_id",
      "version",
      "current_status",
      "submitted_content",
      "content_sha256",
      "source_sha256",
      "approval_claim",
      "documents",
    ],
    {
      id,
      report_no: nullableString,
      work_order_id: id,
      company_id: id,
      version: { type: "integer", minimum: 1 },
      current_status: { type: "string" },
      submitted_content: {
        type: "object",
        description:
          "Only existing submitted human report fields; no fabricated content or current private draft",
        additionalProperties: { type: "string" },
      },
      content_sha256: { type: "string", pattern: "^[a-f0-9]{64}$" },
      source_sha256: { type: "string", pattern: "^[a-f0-9]{64}$" },
      approval_claim: {
        enum: ["not_approved", "recorded_eximera_decision"],
        description:
          "Read-only existing human decision; mock receipt never approves",
      },
      documents: {
        type: "array",
        items: { $ref: "#/components/schemas/DocumentReference" },
      },
    },
  ),
};

const json = (schema: unknown) => ({ "application/json": { schema } });
const errorResponses = Object.fromEntries(
  [400, 401, 403, 404, 409, 413, 415, 429, 503].map((code) => [
    String(code),
    {
      description: (
        {
          400: "Contract validation",
          401: "Authentication",
          403: "Authorization or CSRF",
          404: "Not found in current scope",
          409: "State/version/idempotency conflict",
          413: "Payload/row limit",
          415: "JSON required",
          429: "Rate limit",
          503: "Disabled or unconfigured",
        } as Record<number, string>
      )[code],
      content: json({ $ref: "#/components/schemas/Error" }),
    },
  ]),
);
const op = (summary: string, security: unknown, body?: unknown) => ({
  summary,
  security,
  responses: { "200": { description: "Success" }, ...errorResponses },
  ...(body ? { requestBody: { required: true, content: json(body) } } : {}),
});
const portal = [{ portalSession: [] }],
  machine = [{ integrationBearer: [] }];
const reason = { type: "string", minLength: 1, maxLength: 1000 };
export const inspectionIntegrationContract = {
  openapi: "3.1.0",
  info: {
    title: "EXIMERA Inspection Integration — proposed local boundary",
    version: "1.0.0",
    description:
      "TEST ONLY mock implementation; no live external endpoint or automatic business approval. JSON ≤256 KiB. UTC. Inbound accepted is not business-applied. Outbound is an immutable current-state snapshot, not a replay of a historic domain event.",
  },
  tags: [
    {
      name: "Machine",
      description: "Dedicated environment bearer, no portal-cookie fallback",
    },
    {
      name: "Portal",
      description:
        "Scoped existing portal auth; admin-only process/inbox; company queues only own submitted quote/report",
    },
  ],
  paths: {
    "/api/inspection/integration/v1/events": {
      post: {
        ...op("Durably receive a new TEST ONLY request transfer", machine, {
          $ref: "#/components/schemas/InboundEnvelope",
        }),
        parameters: [
          { in: "header", name: "Idempotency-Key", required: true, schema: id },
        ],
        responses: {
          "202": { description: "New durable receipt; business_applied=false" },
          "200": { description: "Same receipt for identical replay" },
          ...errorResponses,
        },
      },
    },
    "/api/inspection/integration/v1/events/{id}": {
      parameters: [{ name: "id", in: "path", required: true, schema: id }],
      get: op(
        "Read inbound status for authenticated eximera-admin source",
        machine,
      ),
    },
    "/api/inspection/integration/v1/reports/{reportId}/documents/{documentId}":
      {
        parameters: ["reportId", "documentId"].map((name) => ({
          name,
          in: "path",
          required: true,
          schema: id,
        })),
        get: {
          ...op(
            "Download a current TEST ONLY report document; stale approval blocked",
            machine,
          ),
          responses: {
            "200": {
              description:
                "Private PDF; X-Content-SHA256 header; no public URL",
              content: {
                "application/pdf": {
                  schema: { type: "string", format: "binary" },
                },
              },
            },
            ...errorResponses,
          },
        },
      },
    ...Object.fromEntries(
      ["admin", "company"].flatMap((side) => {
        const root = "/api/inspection/" + side + "/integration";
        return [
          [
            root + "/contract",
            { get: op("Read this versioned OpenAPI contract", portal) },
          ],
          [
            root + "/overview",
            {
              get: op(
                "Current mode and whole-scope counters; liveConnected=false",
                portal,
              ),
            },
          ],
          [
            root + "/sources",
            {
              get: {
                ...op(
                  "Paginated eligible sources; only submitted quote/report versions",
                  portal,
                ),
                parameters: [
                  {
                    in: "query",
                    name: "kind",
                    schema: {
                      enum: [
                        "request",
                        "quote",
                        "work_order",
                        "operation",
                        "report",
                      ],
                    },
                  },
                  {
                    in: "query",
                    name: "page",
                    schema: { type: "integer", minimum: 1, maximum: 100000 },
                  },
                  {
                    in: "query",
                    name: "pageSize",
                    schema: { type: "integer", minimum: 1, maximum: 50 },
                  },
                ],
              },
            },
          ],
          [
            root + "/sources/{kind}/{id}",
            {
              parameters: [
                {
                  in: "path",
                  name: "kind",
                  required: true,
                  schema: {
                    enum: [
                      "request",
                      "quote",
                      "work_order",
                      "operation",
                      "report",
                    ],
                  },
                },
                { in: "path", name: "id", required: true, schema: id },
              ],
              get: op(
                "Allowlisted current snapshot preview; never private quote/report draft",
                portal,
              ),
            },
          ],
          [
            root + "/outbox",
            {
              get: {
                ...op("Paginated scoped immutable export records", portal),
                parameters: [
                  {
                    in: "query",
                    name: "kind",
                    schema: {
                      enum: [
                        "request",
                        "quote",
                        "work_order",
                        "operation",
                        "report",
                      ],
                    },
                  },
                  {
                    in: "query",
                    name: "status",
                    schema: {
                      enum: [
                        "queued",
                        "in_flight",
                        "retry",
                        "delivered_mock",
                        "dead_letter",
                        "cancelled",
                      ],
                    },
                  },
                  {
                    in: "query",
                    name: "page",
                    schema: { type: "integer", minimum: 1, maximum: 100000 },
                  },
                  {
                    in: "query",
                    name: "pageSize",
                    schema: { type: "integer", minimum: 1, maximum: 50 },
                  },
                ],
              },
              post: {
                ...op(
                  "Queue current snapshot with idempotency key; mock cannot deliver real data",
                  portal,
                  { $ref: "#/components/schemas/QueueCommand" },
                ),
                responses: {
                  "201": {
                    description:
                      "Queued ID, duplicate true/false; same ID for identical snapshot",
                  },
                  ...errorResponses,
                },
              },
            },
          ],
          [
            root + "/outbox/{id}",
            {
              parameters: [
                { in: "path", name: "id", required: true, schema: id },
              ],
              get: op(
                "Scoped envelope, last 100 attempts and safe history",
                portal,
              ),
            },
          ],
        ];
      }),
    ),
    "/api/inspection/admin/integration/inbox": {
      get: op("Paginated inbound review ledger; admin only", portal),
    },
    "/api/inspection/admin/integration/inbox/{id}": {
      parameters: [{ in: "path", name: "id", required: true, schema: id }],
      get: op("Review immutable inbound envelope; admin only", portal),
    },
    "/api/inspection/admin/integration/inbox/{id}/decision": {
      parameters: [{ in: "path", name: "id", required: true, schema: id }],
      post: op(
        "Explicit human apply to DRAFT only or reject; optimistic version lock",
        portal,
        {
          type: "object",
          required: ["action", "edit_version", "reason"],
          properties: {
            action: { enum: ["apply", "reject"] },
            edit_version: { type: "integer", minimum: 0 },
            reason,
          },
        },
      ),
    },
    "/api/inspection/admin/integration/mock-receive": {
      post: op(
        "Explicit admin TEST ONLY inbound simulator; no network call",
        portal,
        {
          type: "object",
          required: ["envelope", "reason"],
          properties: {
            envelope: { $ref: "#/components/schemas/InboundEnvelope" },
            reason,
          },
        },
      ),
    },
    "/api/inspection/admin/integration/outbox/{id}/command": {
      parameters: [{ in: "path", name: "id", required: true, schema: id }],
      post: op(
        "Retry eligible failures or cancel; never alters immutable content",
        portal,
        {
          type: "object",
          required: ["action", "edit_version", "reason"],
          properties: {
            action: { enum: ["retry", "cancel"] },
            edit_version: { type: "integer", minimum: 0 },
            reason,
          },
        },
      ),
    },
    "/api/inspection/admin/integration/process": {
      post: op(
        "Manual bounded TEST ONLY mock batch; lease60s, backoff30s exponential ≤1h, 5 attempts/cycle",
        portal,
        {
          type: "object",
          required: ["reason"],
          properties: {
            reason,
            limit: { type: "integer", minimum: 1, maximum: 10, default: 10 },
          },
        },
      ),
    },
    "/api/inspection/admin/integration/domain-events": {
      get: op(
        "Read legacy domain outbox metadata; no raw payload; never marked delivered by mock",
        portal,
      ),
    },
  },
  components: {
    securitySchemes: {
      integrationBearer: {
        type: "http",
        scheme: "bearer",
        description:
          "INSPECTION_INTEGRATION_TOKEN environment only, 32–512 UTF-8 bytes; mock mode required; HTTPS in deployment; no query/cookie tokens",
      },
      portalSession: {
        type: "apiKey",
        in: "header",
        name: "X-Auth-Token",
        description:
          "Existing portal session (or existing wxm_session cookie/Bearer); writes also require X-WXM-Request: 1 and JSON",
      },
    },
    schemas: {
      ...dataSchemas,
      Error: {
        type: "object",
        required: ["error"],
        properties: { error: { type: "string" } },
      },
      RequestTransferData: eventData,
      InboundEnvelope: {
        type: "object",
        additionalProperties: false,
        required: [
          "schema_version",
          "event_id",
          "idempotency_key",
          "event_type",
          "aggregate_type",
          "aggregate_id",
          "sequence",
          "occurred_at",
          "correlation_id",
          "test_only",
          "data",
        ],
        properties: {
          schema_version: { const: "1.0" },
          event_id: { type: "string", format: "uuid" },
          idempotency_key: id,
          event_type: { const: "eximera.request.transfer_requested.v1" },
          aggregate_type: { const: "inspection_request" },
          aggregate_id: id,
          sequence: { const: 1 },
          occurred_at: {
            type: "string",
            format: "date-time",
            description: "Canonical UTC YYYY-MM-DDTHH:mm:ss.sssZ",
          },
          correlation_id: { type: "string", format: "uuid" },
          test_only: {
            const: true,
            description:
              "Only TEST ONLY accepted until a verified live adapter exists; commodity_name starts [TEST ONLY / DEMO]",
          },
          data: { $ref: "#/components/schemas/RequestTransferData" },
        },
      },
      QueueCommand: {
        type: "object",
        required: ["kind", "entity_id", "idempotency_key", "reason"],
        properties: {
          kind: {
            enum: ["request", "quote", "work_order", "operation", "report"],
          },
          entity_id: id,
          idempotency_key: id,
          reason,
          scenario: {
            enum: ["success", "retry_once", "reject", "ack_lost_once"],
            default: "success",
            description: "Admin-only fault scenarios; companies only success",
          },
          source_event_id: {
            ...id,
            description:
              "Optional matching legacy outbox event. Snapshot is CURRENT state; legacy event not acknowledged.",
          },
        },
      },
      OutboundEnvelope: {
        type: "object",
        required: [
          "schema_version",
          "event_id",
          "idempotency_key",
          "event_type",
          "aggregate_type",
          "aggregate_id",
          "sequence",
          "occurred_at",
          "correlation_id",
          "test_only",
          "data",
        ],
        properties: {
          schema_version: { const: "1.0" },
          event_id: { type: "string", format: "uuid" },
          idempotency_key: id,
          event_type: {
            enum: [
              "inspection.request.snapshot.v1",
              "inspection.quote.snapshot.v1",
              "inspection.work_order.snapshot.v1",
              "inspection.operation.snapshot.v1",
              "inspection.report.snapshot.v1",
            ],
          },
          aggregate_type: {
            enum: ["request", "quote", "work_order", "operation", "report"],
          },
          aggregate_id: id,
          sequence: { type: "integer", minimum: 1 },
          occurred_at: { type: "string", format: "date-time" },
          correlation_id: { type: "string", format: "uuid" },
          test_only: { type: "boolean" },
          data: {
            oneOf: [
              "RequestSnapshot",
              "QuoteSnapshot",
              "WorkOrderSnapshot",
              "OperationSnapshot",
              "ReportSnapshot",
            ].map((name) => ({ $ref: "#/components/schemas/" + name })),
          },
        },
      },
    },
  },
} as const;
