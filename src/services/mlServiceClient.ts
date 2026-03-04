import { config } from "../config/index.js";

const BASE_URL = config.mlServiceUrl;

async function fetchJson<T>(path: string, method = "GET"): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, { method });
  if (!res.ok) {
    throw new Error(`ML service error: ${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<T>;
}

// Training
export async function trainAllModels(start = "-7d") {
  return fetchJson(`/ml/train/all?start=${encodeURIComponent(start)}`, "POST");
}

export async function trainAnomalyModel(machineId: string, start = "-7d") {
  return fetchJson(
    `/ml/train/anomaly/${machineId}?start=${encodeURIComponent(start)}`,
    "POST"
  );
}

export async function trainForecastModel(machineId: string, start = "-7d") {
  return fetchJson(
    `/ml/train/forecast/${machineId}?start=${encodeURIComponent(start)}`,
    "POST"
  );
}

// Anomalies
export async function getAllAnomalies(start = "-1h") {
  return fetchJson(`/ml/anomalies?start=${encodeURIComponent(start)}`);
}

export async function getMachineAnomalies(machineId: string, start = "-1h") {
  return fetchJson(
    `/ml/anomalies/${machineId}?start=${encodeURIComponent(start)}`
  );
}

// Forecast
export async function getForecast(machineId: string, horizon = 24) {
  return fetchJson(`/ml/forecast/${machineId}?horizon=${horizon}`);
}

// Efficiency
export async function getAllEfficiency() {
  return fetchJson("/ml/efficiency");
}

export async function getMachineEfficiency(machineId: string) {
  return fetchJson(`/ml/efficiency/${machineId}`);
}
