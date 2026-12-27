// Reusable Input Validation Utilities for NEOXZ Core Forms & API Payloads

export interface ValidationResult<T = string> {
  valid: boolean;
  value?: T;
  error?: string;
}

export function validateNonEmptyText(
  input: string,
  options: {
    fieldName: string;
    minLen?: number;
    maxLen?: number;
  }
): ValidationResult<string> {
  const trimmed = String(input ?? '').trim();
  const minLen = options.minLen ?? 1;
  const maxLen = options.maxLen ?? 2000;

  if (trimmed.length < minLen) {
    return {
      valid: false,
      error:
        minLen <= 1
          ? `${options.fieldName} is required.`
          : `${options.fieldName} must be at least ${minLen} characters.`,
    };
  }

  if (trimmed.length > maxLen) {
    return {
      valid: false,
      error: `${options.fieldName} cannot exceed ${maxLen} characters.`,
    };
  }

  return { valid: true, value: trimmed };
}

export function validateEmail(
  input: string,
  fieldName = 'Email address'
): ValidationResult<string> {
  const trimmed = String(input ?? '').trim().toLowerCase();
  if (!trimmed) {
    return { valid: false, error: `${fieldName} is required.` };
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(trimmed)) {
    return {
      valid: false,
      error: `Please enter a valid ${fieldName.toLowerCase()} (e.g. name@domain.com).`,
    };
  }
  return { valid: true, value: trimmed };
}

export function validatePositiveNumber(
  input: string | number,
  options: {
    fieldName: string;
    min?: number;
    max?: number;
  }
): ValidationResult<number> {
  const raw = typeof input === 'number' ? input : Number(String(input ?? '').trim());
  const min = options.min ?? 0.01;
  const max = options.max ?? 1_000_000_000;

  if (!Number.isFinite(raw)) {
    return {
      valid: false,
      error: `${options.fieldName} must be a valid numeric value.`,
    };
  }
  if (raw < min) {
    return {
      valid: false,
      error: `${options.fieldName} must be at least ${min}.`,
    };
  }
  if (raw > max) {
    return {
      valid: false,
      error: `${options.fieldName} cannot exceed ${max.toLocaleString()}.`,
    };
  }

  return { valid: true, value: raw };
}

export function validateUrl(
  input: string,
  options?: {
    fieldName?: string;
    allowedProtocols?: string[];
  }
): ValidationResult<string> {
  const fieldName = options?.fieldName ?? 'URL';
  const allowedProtocols = options?.allowedProtocols ?? ['https:', 'http:'];
  const trimmed = String(input ?? '').trim();

  if (!trimmed) {
    return { valid: false, error: `${fieldName} is required.` };
  }

  try {
    const parsed = new URL(trimmed);
    if (!allowedProtocols.includes(parsed.protocol)) {
      return {
        valid: false,
        error: `${fieldName} must start with ${allowedProtocols.join(' or ')}.`,
      };
    }
    return { valid: true, value: parsed.toString() };
  } catch {
    return {
      valid: false,
      error: `${fieldName} is not a valid URL (include https:// or http://).`,
    };
  }
}

export function validateInvoiceNumber(input: string): ValidationResult<string> {
  const trimmed = String(input ?? '').trim();
  if (!trimmed) {
    return { valid: false, error: 'Invoice reference number is required.' };
  }
  if (trimmed.length < 3 || trimmed.length > 64) {
    return {
      valid: false,
      error: 'Invoice reference must be between 3 and 64 characters.',
    };
  }
  if (!/^[A-Za-z0-9._:/-]+$/.test(trimmed)) {
    return {
      valid: false,
      error: 'Invoice reference contains invalid characters. Use letters, numbers, -, _, ., /, or :.',
    };
  }
  return { valid: true, value: trimmed };
}

export function validateUploadFile(
  file: File | null | undefined,
  options?: {
    maxSizeBytes?: number;
    allowedMimePrefixes?: string[];
    allowedExactTypes?: string[];
  }
): ValidationResult<File> {
  if (!file) {
    return { valid: false, error: 'Please select a file to upload.' };
  }

  const maxSizeBytes = options?.maxSizeBytes ?? 10 * 1024 * 1024; // 10 MB default
  const allowedMimePrefixes = options?.allowedMimePrefixes ?? ['image/'];
  const allowedExactTypes = options?.allowedExactTypes ?? ['application/pdf'];

  if (file.size <= 0) {
    return { valid: false, error: 'The selected file is empty (0 bytes).' };
  }

  if (file.size > maxSizeBytes) {
    const maxMb = (maxSizeBytes / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `File "${file.name}" exceeds the ${maxMb} MB maximum size limit.`,
    };
  }

  const mimeOk =
    allowedExactTypes.includes(file.type) ||
    allowedMimePrefixes.some((prefix) => file.type.startsWith(prefix)) ||
    /\.(png|jpe?g|webp|gif|pdf)$/i.test(file.name);

  if (!mimeOk) {
    return {
      valid: false,
      error: `Unsupported file type for "${file.name}". Upload a PNG, JPG, WEBP, or PDF file.`,
    };
  }

  return { valid: true, value: file };
}

export function validateJsonText<T = unknown>(
  raw: string,
  fieldName = 'JSON payload'
): ValidationResult<T> {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) {
    return { valid: false, error: `${fieldName} cannot be empty.` };
  }
  try {
    const parsed = JSON.parse(trimmed) as T;
    return { valid: true, value: parsed };
  } catch (err: any) {
    return {
      valid: false,
      error: `${fieldName} has invalid JSON syntax: ${err?.message || 'parse failed'}.`,
    };
  }
}
