import { config } from "../config/index.js";

const BASE_URL = config.alertServiceUrl;

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`);
  if (!res.ok) {
    throw new Error(`Alert service error: ${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<T>;
}

export async function getActiveAlerts() {
  return fetchJson("/alerts/active");
}

export async function getAlertHistory(limit = 50, severity?: string) {
  let path = `/alerts/history?limit=${limit}`;
  if (severity) {
    path += `&severity=${encodeURIComponent(severity)}`;
  }
  return fetchJson(path);
}

export async function getMachineAlerts(machineId: string) {
  return fetchJson(`/alerts/machine/${machineId}`);
}

export async function getAlertRules() {
  return fetchJson("/alerts/rules");
}

export async function getAlertSummary() {
  return fetchJson("/alerts/summary");
}
