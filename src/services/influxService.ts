import { InfluxDB } from "@influxdata/influxdb-client";
import { config } from "../config/index.js";

const client = new InfluxDB({
  url: config.influxdb.url,
  token: config.influxdb.token,
});

const queryApi = client.getQueryApi(config.influxdb.org);

export interface MachineInfo {
  machine_id: string;
  machine_type: string;
  last_seen: string;
  current_power_kw: number;
  current_status: string;
}

export interface EnergyReading {
  time: string;
  machine_id: string;
  power_kw: number;
  voltage?: number;
  current?: number;
  power_factor?: number;
  temperature?: number;
}

export async function getMachines(): Promise<MachineInfo[]> {
  const query = `
    from(bucket: "${config.influxdb.bucket}")
      |> range(start: -5m)
      |> filter(fn: (r) => r._measurement == "machine_power" and r._field == "power_kw")
      |> last()
  `;

  const machines: MachineInfo[] = [];
  const rows = await collectRows(query);

  for (const row of rows) {
    machines.push({
      machine_id: row.machine_id,
      machine_type: row.machine_type || "unknown",
      last_seen: row._time,
      current_power_kw: Math.round(row._value * 100) / 100,
      current_status: "unknown",
    });
  }

  // Fetch statuses
  const statusQuery = `
    from(bucket: "${config.influxdb.bucket}")
      |> range(start: -5m)
      |> filter(fn: (r) => r._measurement == "machine_status" and r._field == "state")
      |> last()
  `;
  const statusRows = await collectRows(statusQuery);
  const statusMap = new Map(
    statusRows.map((r) => [r.machine_id, r._value as string])
  );

  for (const m of machines) {
    m.current_status = statusMap.get(m.machine_id) || "unknown";
  }

  return machines;
}

export async function getMachineById(
  machineId: string
): Promise<MachineInfo | null> {
  const machines = await getMachines();
  return machines.find((m) => m.machine_id === machineId) || null;
}

export async function getMachineEnergy(
  machineId: string,
  start: string = "-1h"
): Promise<EnergyReading[]> {
  const query = `
    from(bucket: "${config.influxdb.bucket}")
      |> range(start: ${start})
      |> filter(fn: (r) => r._measurement == "machine_power")
      |> filter(fn: (r) => r.machine_id == "${machineId}")
      |> pivot(rowKey: ["_time"], columnKey: ["_field"], valueColumn: "_value")
  `;

  const rows = await collectRows(query);
  return rows.map((r) => ({
    time: r._time,
    machine_id: r.machine_id,
    power_kw: round(r.power_kw) ?? 0,
    voltage: round(r.voltage),
    current: round(r.current),
    power_factor: round(r.power_factor, 3),
    temperature: round(r.temperature, 1),
  }));
}

export async function getEnergyUsage(
  period: "hourly" | "daily" = "hourly",
  start: string = "-24h"
): Promise<Record<string, unknown>[]> {
  const window = period === "daily" ? "1d" : "1h";
  const query = `
    from(bucket: "${config.influxdb.bucket}")
      |> range(start: ${start})
      |> filter(fn: (r) => r._measurement == "machine_power" and r._field == "power_kw")
      |> aggregateWindow(every: ${window}, fn: mean, createEmpty: false)
  `;

  const rows = await collectRows(query);
  return rows.map((r) => ({
    time: r._time,
    machine_id: r.machine_id,
    mean_power_kw: round(r._value),
    energy_kwh: round(r._value * (period === "daily" ? 24 : 1)),
  }));
}

async function collectRows(query: string): Promise<Record<string, any>[]> {
  const rows: Record<string, any>[] = [];
  return new Promise((resolve, reject) => {
    queryApi.queryRows(query, {
      next(row, tableMeta) {
        rows.push(tableMeta.toObject(row));
      },
      error(err) {
        reject(err);
      },
      complete() {
        resolve(rows);
      },
    });
  });
}

function round(val: unknown, decimals = 2): number | undefined {
  if (val == null || typeof val !== "number") return undefined;
  const factor = 10 ** decimals;
  return Math.round(val * factor) / factor;
}
