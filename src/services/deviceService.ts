import { getDb, type Device } from "../db/database.js";
import { InfluxDB } from "@influxdata/influxdb-client";
import { config } from "../config/index.js";

const client = new InfluxDB({
  url: config.influxdb.url,
  token: config.influxdb.token,
});
const queryApi = client.getQueryApi(config.influxdb.org);

export interface DeviceHealth {
  machine_id: string;
  lastSeen: string | null;
  isOnline: boolean;
  gapMinutes: number | null;
}

// ---- CRUD ----

export function listDevices(): Device[] {
  const rows = getDb()
    .prepare("SELECT * FROM devices ORDER BY machine_id")
    .all() as (Omit<Device, "alert_overrides"> & { alert_overrides: string })[];
  return rows.map(parseDevice);
}

export function getDevice(machineId: string): Device | undefined {
  const row = getDb()
    .prepare("SELECT * FROM devices WHERE machine_id = ?")
    .get(machineId) as
    | (Omit<Device, "alert_overrides"> & { alert_overrides: string })
    | undefined;
  return row ? parseDevice(row) : undefined;
}

export function createDevice(
  data: Omit<Device, "created_at" | "updated_at" | "alert_overrides"> & {
    alert_overrides?: Record<string, unknown>;
  }
): Device {
  const db = getDb();
  db.prepare(
    `INSERT INTO devices (machine_id, factory_id, machine_type, rated_power_kw, collection_mode, alert_overrides)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(
    data.machine_id,
    data.factory_id,
    data.machine_type,
    data.rated_power_kw,
    data.collection_mode,
    JSON.stringify(data.alert_overrides ?? {})
  );
  return getDevice(data.machine_id)!;
}

export function updateDevice(
  machineId: string,
  data: Partial<
    Pick<Device, "factory_id" | "machine_type" | "rated_power_kw" | "collection_mode">
  >
): Device | undefined {
  const fields = Object.entries(data)
    .map(([k]) => `${k} = ?`)
    .join(", ");
  if (!fields) return getDevice(machineId);

  getDb()
    .prepare(
      `UPDATE devices SET ${fields}, updated_at = datetime('now') WHERE machine_id = ?`
    )
    .run(...Object.values(data), machineId);
  return getDevice(machineId);
}

export function updateDeviceThresholds(
  machineId: string,
  overrides: Record<string, unknown>
): Device | undefined {
  const result = getDb()
    .prepare(
      `UPDATE devices SET alert_overrides = ?, updated_at = datetime('now') WHERE machine_id = ?`
    )
    .run(JSON.stringify(overrides), machineId);
  return result.changes > 0 ? getDevice(machineId) : undefined;
}

export function deleteDevice(machineId: string): boolean {
  const result = getDb()
    .prepare("DELETE FROM devices WHERE machine_id = ?")
    .run(machineId);
  return result.changes > 0;
}

// ---- Health check ----

export async function getDeviceHealth(machineId: string): Promise<DeviceHealth> {
  const query = `
    from(bucket: "${config.influxdb.bucket}")
      |> range(start: -24h)
      |> filter(fn: (r) => r._measurement == "machine_power" and r._field == "power_kw")
      |> filter(fn: (r) => r.machine_id == "${machineId}")
      |> last()
  `;

  try {
    const rows = await collectRows(query);
    if (rows.length === 0) {
      return { machine_id: machineId, lastSeen: null, isOnline: false, gapMinutes: null };
    }
    const lastSeen = rows[0]._time as string;
    const gapMs = Date.now() - new Date(lastSeen).getTime();
    const gapMinutes = Math.round(gapMs / 60000);
    const isOnline = gapMinutes <= 2; // online if seen within last 2 minutes
    return { machine_id: machineId, lastSeen, isOnline, gapMinutes };
  } catch {
    return { machine_id: machineId, lastSeen: null, isOnline: false, gapMinutes: null };
  }
}

// ---- Helpers ----

function parseDevice(
  row: Omit<Device, "alert_overrides"> & { alert_overrides: string }
): Device {
  return {
    ...row,
    alert_overrides: JSON.parse(row.alert_overrides || "{}"),
  };
}

async function collectRows(query: string): Promise<Record<string, unknown>[]> {
  const rows: Record<string, unknown>[] = [];
  return new Promise((resolve, reject) => {
    queryApi.queryRows(query, {
      next(row, tableMeta) {
        rows.push(tableMeta.toObject(row));
      },
      error: reject,
      complete() {
        resolve(rows);
      },
    });
  });
}
