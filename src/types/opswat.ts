export interface OpswatAccountInfo {
  nickname: string;
  email: string;
  userid: string;
  sso_user_id: string;
  mdc_license_type: string;
  throttling_limit: number;
  limit_reputation: number;
  limit_threat_intel_search: number;
  limit_prevention: number;
  limit_sandbox: number;
  limit_feed: number;
  max_upload_file_size: number;
  created_at: string;
  updated_at: string;
  status: 'ACTIVE' | 'CONNECTED';
  apiKeyMasked: string;
}

export interface OpswatEngineResult {
  engine: string;
  threat_found: string;
  scan_result_i: number;
  scan_time: number;
  def_time: string;
}

export interface OpswatHashLookupResult {
  file_id?: string;
  data_id?: string;
  hash: string;
  threat_name?: string;
  malware_family?: string;
  scan_results?: {
    scan_all_result_i: number;
    scan_all_result_a: string;
    total_avs: number;
    total_detected_avs: number;
    scan_details: Record<string, OpswatEngineResult>;
  };
  file_info?: {
    file_size?: number;
    upload_timestamp?: string;
    display_name?: string;
    file_type_description?: string;
  };
  sanitized?: {
    result: string;
    progress_percentage: number;
    reason?: string;
  };
}

export interface OpswatIpLookupResult {
  address: string;
  detected_by: number;
  sources: Array<{
    provider: string;
    assessment: string;
    status: number;
    verdict?: string;
  }>;
  startTime: string;
}

export interface OpswatUrlLookupResult {
  address: string;
  detected_by: number;
  sources: Array<{
    provider: string;
    assessment: string;
    status: number;
    verdict?: string;
  }>;
  startTime: string;
}

export interface OpswatAuditScanRecord {
  id: string;
  targetType: 'hash' | 'ip' | 'url' | 'file';
  targetValue: string;
  threatName: string;
  detectedCount: number;
  totalEngines: number;
  verdict: 'Clean' | 'Infected' | 'Suspicious' | 'Whitelisted' | 'Scanning' | 'Unknown';
  scanTime: string;
  details?: string;
}
