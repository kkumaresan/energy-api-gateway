import { config } from "../config/index.js";

const BASE_URL = config.analyticsServiceUrl;

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`);
  if (!res.ok) {
    throw new Error(
      `Analytics service error: ${res.status} ${res.statusText}`
    );
  }
  return res.json() as Promise<T>;
}

export async function getHourlyEnergy(start = "-2h") {
  return fetchJson(`/analytics/energy/hourly?start=${encodeURIComponent(start)}`);
}

export async function getDailyEnergy(start = "-25h") {
  return fetchJson(`/analytics/energy/daily?start=${encodeURIComponent(start)}`);
}

export async function getShiftEnergy(start = "-25h") {
  return fetchJson(`/analytics/energy/shift?start=${encodeURIComponent(start)}`);
}

export async function getIdleMachines(start = "-1h") {
  return fetchJson(`/analytics/idle?start=${encodeURIComponent(start)}`);
}

export async function getPeakDemand(start = "-24h") {
  return fetchJson(`/analytics/peak-demand?start=${encodeURIComponent(start)}`);
}

export async function getEnergyCost(start = "-24h") {
  return fetchJson(`/analytics/cost?start=${encodeURIComponent(start)}`);
}
