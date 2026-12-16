import type { SatelliteGeometry } from "./satellite-geometry";

export const SPACE_EYE_WORKFLOW = "data_ingestion/spaceeye/spaceeye";

type JsonRecord = Record<string, unknown>;

export interface SpaceEyeServiceStatus {
  configured: boolean;
  reachable: boolean;
  workflowAvailable: boolean;
}

export interface SpaceEyeRunSummary {
  id: string;
  status: string;
  name: string | null;
  workflow: string | null;
  outputSinks: string[];
  hasOutput: boolean;
}

function asRecord(value: unknown): JsonRecord | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonRecord)
    : null;
}

function getFarmVibesConfig() {
  const rawUrl = process.env.FARMVIBES_AI_API_URL?.trim();
  if (!rawUrl) return null;

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("SPACE_EYE_INVALID_API_URL");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("SPACE_EYE_INVALID_API_URL");
  }
  if (parsed.username || parsed.password || parsed.search || parsed.hash) {
    throw new Error("SPACE_EYE_INVALID_API_URL");
  }

  return {
    baseUrl: parsed.toString().replace(/\/$/, ""),
    token: process.env.FARMVIBES_AI_API_TOKEN?.trim() || "",
  };
}

function getHeaders(token: string, json = false): Record<string, string> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (json) headers["Content-Type"] = "application/json";
  // FarmVibes.AI itself documents an unauthenticated REST API. This optional
  // bearer token is intended for an authenticated reverse proxy in front of it.
  if (token) headers.Authorization = "Bearer " + token;
  return headers;
}

async function readJson(response: Response): Promise<unknown> {
  return response.json().catch(() => null);
}

function workflowNames(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.flatMap((item) => {
      if (typeof item === "string") return [item];
      const record = asRecord(item);
      return typeof record?.name === "string" ? [record.name] : [];
    });
  }
  const record = asRecord(value);
  return Array.isArray(record?.workflows)
    ? workflowNames(record.workflows)
    : [];
}

export function isSpaceEyeRunId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
  );
}

export function buildSpaceEyeRunPayload(
  geometry: SatelliteGeometry,
  from: string,
  to: string,
  farmName: string,
) {
  return {
    name: "SENSOTECH SpaceEye · " + farmName.slice(0, 80),
    workflow: SPACE_EYE_WORKFLOW,
    parameters: null,
    user_input: {
      start_date: from + "T00:00:00Z",
      end_date: to + "T23:59:59Z",
      geojson: {
        type: "FeatureCollection",
        features: [
          {
            type: "Feature",
            properties: {},
            geometry,
          },
        ],
      },
    },
  };
}

export function summarizeSpaceEyeRun(value: unknown): SpaceEyeRunSummary | null {
  const top = asRecord(value);
  if (!top) return null;
  const record = asRecord(top.run) ?? asRecord(top.result) ?? top;
  const id = record.id ?? record.run_id ?? record.runId;
  if (!isSpaceEyeRunId(id)) return null;

  const output = asRecord(record.output) ?? asRecord(record.outputs);
  const outputSinks = output ? Object.keys(output) : [];
  const rawStatus = record.status ?? record.state ?? record.run_status;
  return {
    id,
    status: typeof rawStatus === "string" ? rawStatus.toLowerCase() : "unknown",
    name: typeof record.name === "string" ? record.name : null,
    workflow: typeof record.workflow === "string" ? record.workflow : null,
    outputSinks,
    hasOutput: outputSinks.length > 0,
  };
}

export async function checkSpaceEyeService(): Promise<SpaceEyeServiceStatus> {
  const config = getFarmVibesConfig();
  if (!config) {
    return { configured: false, reachable: false, workflowAvailable: false };
  }

  try {
    const response = await fetch(config.baseUrl + "/v0/workflows", {
      headers: getHeaders(config.token),
      signal: AbortSignal.timeout(12_000),
    });
    if (!response.ok) {
      return { configured: true, reachable: false, workflowAvailable: false };
    }
    const names = workflowNames(await readJson(response));
    return {
      configured: true,
      reachable: true,
      workflowAvailable: names.includes(SPACE_EYE_WORKFLOW),
    };
  } catch {
    return { configured: true, reachable: false, workflowAvailable: false };
  }
}

export async function submitSpaceEyeRun(
  geometry: SatelliteGeometry,
  from: string,
  to: string,
  farmName: string,
): Promise<SpaceEyeRunSummary> {
  const config = getFarmVibesConfig();
  if (!config) throw new Error("SPACE_EYE_NOT_CONFIGURED");

  const service = await checkSpaceEyeService();
  if (!service.reachable) throw new Error("SPACE_EYE_SERVICE_UNREACHABLE");
  if (!service.workflowAvailable) throw new Error("SPACE_EYE_WORKFLOW_UNAVAILABLE");

  const response = await fetch(config.baseUrl + "/v0/runs", {
    method: "POST",
    headers: getHeaders(config.token, true),
    body: JSON.stringify(buildSpaceEyeRunPayload(geometry, from, to, farmName)),
    signal: AbortSignal.timeout(30_000),
  });
  const payload = await readJson(response);
  if (!response.ok) {
    throw new Error("SPACE_EYE_SUBMISSION_FAILED_" + response.status);
  }
  const summary = summarizeSpaceEyeRun(payload);
  if (!summary) throw new Error("SPACE_EYE_INVALID_RUN_RESPONSE");
  return summary;
}

export async function getSpaceEyeRun(runId: string): Promise<SpaceEyeRunSummary> {
  const config = getFarmVibesConfig();
  if (!config) throw new Error("SPACE_EYE_NOT_CONFIGURED");
  if (!isSpaceEyeRunId(runId)) throw new Error("SPACE_EYE_INVALID_RUN_ID");

  const response = await fetch(
    config.baseUrl + "/v0/runs/" + encodeURIComponent(runId),
    {
      headers: getHeaders(config.token),
      signal: AbortSignal.timeout(15_000),
    },
  );
  const payload = await readJson(response);
  if (!response.ok) {
    throw new Error("SPACE_EYE_STATUS_FAILED_" + response.status);
  }
  const summary = summarizeSpaceEyeRun(payload);
  if (!summary) throw new Error("SPACE_EYE_INVALID_RUN_RESPONSE");
  return summary;
}
