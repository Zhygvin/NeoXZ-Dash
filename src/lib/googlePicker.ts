import { clearWorkspaceAccessToken, isValidGoogleAccessToken } from './firebase';
import { WorkspaceAuthError } from './workspace';

export type GooglePickerViewPreset =
  | 'all_docs'
  | 'documents'
  | 'spreadsheets'
  | 'folders'
  | 'upload';

export interface GooglePickerDocument {
  id: string;
  name: string;
  mimeType: string;
  url?: string;
  embedUrl?: string;
  iconUrl?: string;
  lastEditedUtc?: number;
  sizeBytes?: number;
  type?: string;
  serviceId?: string;
  parentId?: string;
  isShared?: boolean;
}

export interface DriveFileMetadata {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  createdTime?: string;
  webViewLink?: string;
  iconLink?: string;
  shared?: boolean;
  trashed?: boolean;
  owners?: Array<{
    displayName?: string;
    emailAddress?: string;
  }>;
  sharingUser?: {
    displayName?: string;
    emailAddress?: string;
  };
  capabilities?: {
    canEdit?: boolean;
    canTrash?: boolean;
    canShare?: boolean;
    canDownload?: boolean;
  };
}

export interface OpenGooglePickerOptions {
  accessToken: string;
  viewPreset?: GooglePickerViewPreset;
  multiSelect?: boolean;
  title?: string;
  onPicked: (docs: GooglePickerDocument[]) => void;
  onCancel?: () => void;
}

declare global {
  interface Window {
    gapi?: {
      load: (
        libraries: string,
        optionsOrCallback:
          | (() => void)
          | {
              callback?: () => void;
              onerror?: () => void;
              timeout?: number;
              ontimeout?: () => void;
            }
      ) => void;
    };
    google?: {
      picker?: {
        Action: {
          PICKED: string;
          CANCEL: string;
          LOADED: string;
        };
        Feature: {
          MULTISELECT_ENABLED: string;
          NAV_HIDDEN: string;
          SUPPORT_DRIVES: string;
        };
        ViewId: {
          DOCS: string;
          DOCUMENTS: string;
          SPREADSHEETS: string;
          PRESENTATIONS: string;
          FOLDERS: string;
          PDFS: string;
          DOCS_IMAGES: string;
        };
        DocsView: new (viewId?: string) => {
          setIncludeFolders: (include: boolean) => any;
          setSelectFolderEnabled: (enable: boolean) => any;
          setMimeTypes: (mimeTypes: string) => any;
        };
        DocsUploadView: new () => {
          setIncludeFolders: (include: boolean) => any;
        };
        PickerBuilder: new () => {
          addView: (view: unknown) => any;
          enableFeature: (feature: string) => any;
          setOAuthToken: (token: string) => any;
          setOrigin: (origin: string) => any;
          setTitle: (title: string) => any;
          setCallback: (cb: (data: any) => void) => any;
          build: () => {
            setVisible: (visible: boolean) => void;
          };
        };
      };
    };
  }
}

const GAPI_SCRIPT_SRC = 'https://apis.google.com/js/api.js';
let pickerLoaderPromise: Promise<void> | null = null;

function loadGapiScript(): Promise<void> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('Google Picker is only available in a browser environment.'));
  }

  if (window.gapi) {
    return Promise.resolve();
  }

  return new Promise<void>((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="${GAPI_SCRIPT_SRC}"]`
    );

    const handleLoad = () => {
      if (window.gapi) {
        resolve();
      } else {
        reject(new Error('Google API script loaded, but window.gapi was not initialized.'));
      }
    };

    const handleError = () => {
      reject(new Error('Failed to load Google API script (https://apis.google.com/js/api.js).'));
    };

    if (existingScript) {
      if (window.gapi) {
        resolve();
        return;
      }
      existingScript.addEventListener('load', handleLoad, { once: true });
      existingScript.addEventListener('error', handleError, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = GAPI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.addEventListener('load', handleLoad, { once: true });
    script.addEventListener('error', handleError, { once: true });
    document.head.appendChild(script);
  });
}

/**
 * Loads the client-side Google Picker widget library via gapi.load('picker').
 */
export async function loadGooglePickerApi(): Promise<void> {
  if (typeof window !== 'undefined' && window.google?.picker) {
    return;
  }

  if (!pickerLoaderPromise) {
    pickerLoaderPromise = (async () => {
      await loadGapiScript();

      if (window.google?.picker) {
        return;
      }

      if (!window.gapi?.load) {
        throw new Error('Google API loader (gapi.load) is unavailable.');
      }

      await new Promise<void>((resolve, reject) => {
        window.gapi!.load('picker', {
          callback: () => {
            if (window.google?.picker) {
              resolve();
            } else {
              reject(new Error('Google Picker library failed to register on window.google.picker.'));
            }
          },
          onerror: () => reject(new Error('Failed to load Google Picker module via gapi.load.')),
          timeout: 12000,
          ontimeout: () => reject(new Error('Timed out while loading Google Picker module.')),
        });
      });
    })().catch((err) => {
      pickerLoaderPromise = null;
      throw err;
    });
  }

  return pickerLoaderPromise;
}

/**
 * Resolves the safe iframe/window origin required by PickerBuilder.setOrigin().
 */
export function getPickerOrigin(): string {
  if (typeof window === 'undefined') return '';
  if (window.location.ancestorOrigins && window.location.ancestorOrigins.length > 0) {
    return window.location.ancestorOrigins[window.location.ancestorOrigins.length - 1];
  }
  return window.location.origin;
}

/**
 * Opens the client-side Google Picker dialog using ONLY the active OAuth access token
 * and iframe-safe origin (no developer key required).
 */
export async function openGooglePicker(options: OpenGooglePickerOptions): Promise<void> {
  const {
    accessToken,
    viewPreset = 'all_docs',
    multiSelect = false,
    title = 'Select Google Drive Files',
    onPicked,
    onCancel,
  } = options;

  if (!isValidGoogleAccessToken(accessToken)) {
    throw new WorkspaceAuthError(
      'Google Workspace OAuth authorization is required before opening Google Picker.',
      401
    );
  }

  await loadGooglePickerApi();

  const pickerNs = window.google?.picker;
  if (!pickerNs) {
    throw new Error('Google Picker SDK is unavailable after loading.');
  }

  const pickerOrigin = getPickerOrigin();
  const builder = new pickerNs.PickerBuilder()
    .setOAuthToken(accessToken)
    .setOrigin(pickerOrigin)
    .setTitle(title);

  if (viewPreset === 'documents') {
    builder.addView(pickerNs.ViewId.DOCUMENTS);
  } else if (viewPreset === 'spreadsheets') {
    builder.addView(pickerNs.ViewId.SPREADSHEETS);
  } else if (viewPreset === 'folders') {
    const foldersView = new pickerNs.DocsView(pickerNs.ViewId.FOLDERS)
      .setIncludeFolders(true)
      .setSelectFolderEnabled(true);
    builder.addView(foldersView);
  } else if (viewPreset === 'upload') {
    const uploadView = new pickerNs.DocsUploadView().setIncludeFolders(true);
    builder.addView(uploadView);
  } else {
    builder.addView(pickerNs.ViewId.DOCS);
    const uploadView = new pickerNs.DocsUploadView().setIncludeFolders(true);
    builder.addView(uploadView);
  }

  if (multiSelect) {
    builder.enableFeature(pickerNs.Feature.MULTISELECT_ENABLED);
  }
  builder.enableFeature(pickerNs.Feature.SUPPORT_DRIVES);

  builder.setCallback((data: any) => {
    if (!data) return;
    if (data.action === pickerNs.Action.PICKED) {
      const docs: GooglePickerDocument[] = Array.isArray(data.docs)
        ? data.docs.map((doc: any) => ({
            id: String(doc.id || ''),
            name: String(doc.name || 'Untitled File'),
            mimeType: String(doc.mimeType || 'application/octet-stream'),
            url: typeof doc.url === 'string' ? doc.url : undefined,
            embedUrl: typeof doc.embedUrl === 'string' ? doc.embedUrl : undefined,
            iconUrl: typeof doc.iconUrl === 'string' ? doc.iconUrl : undefined,
            lastEditedUtc: typeof doc.lastEditedUtc === 'number' ? doc.lastEditedUtc : undefined,
            sizeBytes: typeof doc.sizeBytes === 'number' ? doc.sizeBytes : undefined,
            type: typeof doc.type === 'string' ? doc.type : undefined,
            serviceId: typeof doc.serviceId === 'string' ? doc.serviceId : undefined,
            parentId: typeof doc.parentId === 'string' ? doc.parentId : undefined,
            isShared: typeof doc.isShared === 'boolean' ? doc.isShared : undefined,
          }))
        : [];
      onPicked(docs);
    } else if (data.action === pickerNs.Action.CANCEL) {
      onCancel?.();
    }
  });

  const picker = builder.build();
  picker.setVisible(true);
}

/**
 * Fetches detailed Drive v3 metadata for a picked file using drive.metadata.readonly / drive.file scope.
 */
export async function fetchDriveFileMetadata(
  accessToken: string,
  fileId: string
): Promise<DriveFileMetadata> {
  if (!isValidGoogleAccessToken(accessToken)) {
    throw new WorkspaceAuthError(
      'Google Workspace OAuth authorization is required to read Drive file metadata.',
      401
    );
  }

  const safeId = fileId.trim();
  if (!safeId) {
    throw new Error('Drive file ID is required.');
  }

  const fields =
    'id,name,mimeType,size,modifiedTime,createdTime,webViewLink,iconLink,shared,trashed,owners(displayName,emailAddress),sharingUser(displayName,emailAddress),capabilities(canEdit,canTrash,canShare,canDownload)';
  const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
    safeId
  )}?fields=${encodeURIComponent(fields)}&supportsAllDrives=true`;

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
  });

  if (response.status === 401) {
    clearWorkspaceAccessToken();
    throw new WorkspaceAuthError(
      'Google Workspace OAuth session expired or returned invalid credentials (401). Please sign in with Google again.',
      401
    );
  }

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Drive metadata lookup failed (${response.status}): ${errText}`);
  }

  return response.json();
}

export function sanitizeDriveExternalUrl(rawUrl?: string | null): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
