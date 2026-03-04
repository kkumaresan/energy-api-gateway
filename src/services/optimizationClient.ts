import { config } from "../config/index.js";

const BASE_URL = config.optimizationServiceUrl;

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`);
  if (!res.ok) {
    throw new Error(`Optimization service error: ${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<T>;
}

export async function getSuggestions(range = "-24h") {
  return fetchJson(`/optimization/suggestions?range=${encodeURIComponent(range)}`);
}

export async function getCompressorOptimization(range = "-24h") {
  return fetchJson(`/optimization/compressor?range=${encodeURIComponent(range)}`);
}

export async function getCompressorOptimizationById(machineId: string, range = "-24h") {
  return fetchJson(
    `/optimization/compressor/${machineId}?range=${encodeURIComponent(range)}`
  );
}

export async function getScheduleOptimization(range = "-24h") {
  return fetchJson(`/optimization/schedule?range=${encodeURIComponent(range)}`);
}

export async function getPeakReduction(range = "-24h") {
  return fetchJson(`/optimization/peak-reduction?range=${encodeURIComponent(range)}`);
}
