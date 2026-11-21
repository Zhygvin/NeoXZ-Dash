/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * NEOXZ Engineering Inc. - Deployment Table CSV Export Utility
 * Generates RFC 4180 compliant, spreadsheet-injection-safe CSV exports
 * for Active Deployments & Nodes to supplement branded PDF reporting.
 */

export interface DeploymentCsvRow {
  name: string;
  status: string;
  region: string;
  uptime: number;
}

export interface CsvExportResult {
  filename: string;
  rowCount: number;
}

const formatUptimeLabel = (seconds: number): string => {
  if (typeof seconds !== 'number' || Number.isNaN(seconds) || seconds < 0) {
    return '0s';
  }
  const whole = Math.floor(seconds);
  const h = Math.floor(whole / 3600);
  const m = Math.floor((whole % 3600) / 60);
  const s = Math.floor(whole % 60);
  if (h > 0) return `${h}h ${m}m ${s}s`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
};

/**
 * Escapes a CSV cell in compliance with RFC 4180 and neutralizes
 * spreadsheet formula injection vectors (CWE-1236).
 */
export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }

  let str = String(value);

  // Neutralize formula injection prefixes (=, +, -, @, tab, CR) on non-numeric strings
  const isFiniteNumeric = typeof value === 'number' && Number.isFinite(value);
  if (!isFiniteNumeric && /^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }

  if (/[",\r\n]/.test(str) || str.startsWith("'")) {
    return `"${str.replace(/"/g, '""')}"`;
  }

  return str;
}

/**
 * Builds RFC 4180 CSV content for the provided deployment rows.
 */
export function buildDeploymentsCsvContent(
  deployments: DeploymentCsvRow[],
  exportedAt: Date = new Date()
): string {
  const exportedIso = exportedAt.toISOString();
  const headers = ['Service', 'Status', 'Region', 'Uptime', 'Uptime (Seconds)', 'Exported At (UTC)'];

  const lines: string[] = [headers.map(escapeCsvCell).join(',')];

  for (const row of deployments) {
    const safeUptime =
      typeof row.uptime === 'number' && Number.isFinite(row.uptime) ? Math.max(0, Math.floor(row.uptime)) : 0;

    lines.push(
      [
        escapeCsvCell(row.name ?? ''),
        escapeCsvCell(row.status ?? ''),
        escapeCsvCell(row.region ?? ''),
        escapeCsvCell(formatUptimeLabel(safeUptime)),
        escapeCsvCell(safeUptime),
        escapeCsvCell(exportedIso),
      ].join(',')
    );
  }

  // Prepend UTF-8 BOM for clean Excel / Google Sheets Unicode handling
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

/**
 * Generates and downloads a CSV file containing the current deployment table data.
 */
export function exportDeploymentsCsv(
  deployments: DeploymentCsvRow[],
  options?: { timestamp?: Date; filenamePrefix?: string }
): CsvExportResult {
  const now = options?.timestamp || new Date();
  const datePart = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-${String(
    now.getUTCDate()
  ).padStart(2, '0')}`;
  const timePart = `${String(now.getUTCHours()).padStart(2, '0')}${String(now.getUTCMinutes()).padStart(
    2,
    '0'
  )}${String(now.getUTCSeconds()).padStart(2, '0')}`;
  const prefix = options?.filenamePrefix || 'NEOXZ_Active_Deployments';
  const filename = `${prefix}_${datePart}_${timePart}.csv`;

  const csvContent = buildDeploymentsCsvContent(deployments, now);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return {
    filename,
    rowCount: deployments.length,
  };
}
