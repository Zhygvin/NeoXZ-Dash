import { clearWorkspaceAccessToken, isValidGoogleAccessToken } from './firebase';
import { safeJsonParse, safeLocalStorageSet } from './errorHandler';

// Google Workspace API helper service

export class WorkspaceAuthError extends Error {
  public readonly isAuthError = true;
  public readonly status: number;

  constructor(message: string, status = 401) {
    super(message);
    this.name = 'WorkspaceAuthError';
    this.status = status;
  }
}

export function isWorkspaceAuthError(err: unknown): err is WorkspaceAuthError {
  return (
    err instanceof WorkspaceAuthError ||
    (typeof err === 'object' && err !== null && (err as any).isAuthError === true)
  );
}

export interface WorkspaceFile {
  id: string;
  name: string;
  mimeType: string;
  webViewLink?: string;
  iconLink?: string;
  modifiedTime?: string;
}

export interface GmailMessage {
  id: string;
  threadId: string;
  snippet: string;
  subject: string;
  from: string;
  to: string;
  date: string;
}

export interface CalendarEvent {
  id: string;
  summary: string;
  description?: string;
  start: string; // ISO string
  end: string;   // ISO string
  location?: string;
}

function assertValidWorkspaceToken(token: string): void {
  if (!isValidGoogleAccessToken(token)) {
    throw new WorkspaceAuthError(
      'Google Workspace OAuth authorization is required. Sign in with Google to connect.',
      401
    );
  }
}

// Helper to make fetch calls to Google APIs with a validated OAuth token
async function googleFetch(url: string, token: string, options: RequestInit = {}) {
  assertValidWorkspaceToken(token);

  const headers = {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  const response = await fetch(url, { ...options, headers });
  if (response.status === 401) {
    clearWorkspaceAccessToken();
    throw new WorkspaceAuthError(
      'Google Workspace OAuth session expired or returned invalid credentials (401). Please sign in with Google again.',
      401
    );
  }
  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Google API request failed: ${response.status} ${response.statusText}. Details: ${errText}`);
  }
  return response.json();
}

// ==========================================
// 1. GOOGLE DRIVE API (v3)
// ==========================================

export async function listDriveFiles(token: string, search?: string): Promise<WorkspaceFile[]> {
  let url = 'https://www.googleapis.com/drive/v3/files?fields=files(id,name,mimeType,webViewLink,iconLink,modifiedTime)&pageSize=30&orderBy=modifiedTime desc';
  if (search) {
    // Escape single quotes for search syntax
    const safeSearch = search.replace(/'/g, "\\'");
    url += `&q=name contains '${safeSearch}' and trashed = false`;
  } else {
    url += '&q=trashed = false';
  }
  const data = await googleFetch(url, token);
  return data.files || [];
}

export async function createDriveFile(token: string, name: string, mimeType: string): Promise<WorkspaceFile> {
  const url = 'https://www.googleapis.com/drive/v3/files';
  return googleFetch(url, token, {
    method: 'POST',
    body: JSON.stringify({ name, mimeType })
  });
}

export async function deleteDriveFile(token: string, fileId: string): Promise<void> {
  assertValidWorkspaceToken(token);
  const url = `https://www.googleapis.com/drive/v3/files/${fileId}`;
  const headers = { 'Authorization': `Bearer ${token}` };
  const response = await fetch(url, { method: 'DELETE', headers });
  if (response.status === 401) {
    clearWorkspaceAccessToken();
    throw new WorkspaceAuthError('Google Workspace session expired (401). Please sign in with Google again.', 401);
  }
  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Failed to delete file: ${errText}`);
  }
}

// ==========================================
// 2. GOOGLE SHEETS API (v4)
// ==========================================

export async function createSpreadsheet(token: string, title: string): Promise<any> {
  const url = 'https://sheets.googleapis.com/v4/spreadsheets';
  return googleFetch(url, token, {
    method: 'POST',
    body: JSON.stringify({
      properties: { title }
    })
  });
}

export async function readSpreadsheetValues(token: string, spreadsheetId: string, range: string): Promise<string[][]> {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}`;
  const data = await googleFetch(url, token);
  return data.values || [];
}

export async function appendSpreadsheetValues(token: string, spreadsheetId: string, range: string, rowValues: any[]): Promise<any> {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}:append?valueInputOption=RAW`;
  return googleFetch(url, token, {
    method: 'POST',
    body: JSON.stringify({
      values: [rowValues]
    })
  });
}

// ==========================================
// 3. GMAIL API (v1)
// ==========================================

export async function listGmailMessages(token: string): Promise<GmailMessage[]> {
  const listUrl = 'https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=10';
  const data = await googleFetch(listUrl, token);
  if (!data.messages || data.messages.length === 0) return [];

  const detailsPromises = data.messages.map(async (msg: { id: string }) => {
    try {
      const msgDetails = await googleFetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}`, token);

      const headers = msgDetails.payload?.headers || [];
      const getHeader = (name: string) => headers.find((h: any) => h.name.toLowerCase() === name.toLowerCase())?.value || '';

      return {
        id: msgDetails.id,
        threadId: msgDetails.threadId,
        snippet: msgDetails.snippet || '',
        subject: getHeader('subject') || '(No Subject)',
        from: getHeader('from') || 'Unknown Sender',
        to: getHeader('to') || 'Unknown Recipient',
        date: getHeader('date') || ''
      };
    } catch (e) {
      if (isWorkspaceAuthError(e)) throw e;
      console.warn(`Error loading message details for ${msg.id}`, e);
      return null;
    }
  });

  const resolved = await Promise.all(detailsPromises);
  return resolved.filter((m): m is GmailMessage => m !== null);
}

export async function sendGmailEmail(token: string, to: string, subject: string, body: string): Promise<any> {
  const url = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';

  const emailLines = [
    `To: ${to}`,
    `Subject: ${subject}`,
    'Content-Type: text/plain; charset=utf-8',
    'MIME-Version: 1.0',
    '',
    body
  ];

  const emailStr = emailLines.join('\r\n');
  const base64Safe = btoa(unescape(encodeURIComponent(emailStr)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  return googleFetch(url, token, {
    method: 'POST',
    body: JSON.stringify({
      raw: base64Safe
    })
  });
}

// ==========================================
// 4. GOOGLE CALENDAR API (v3)
// ==========================================

export async function listCalendarEvents(token: string): Promise<CalendarEvent[]> {
  // Fetch up to 15 upcoming events
  const now = new Date().toISOString();
  const url = `https://www.googleapis.com/calendar/v3/calendars/primary/events?orderBy=startTime&singleEvents=true&timeMin=${now}&maxResults=15`;
  const data = await googleFetch(url, token);
  if (!data.items) return [];

  return data.items.map((item: any) => ({
    id: item.id,
    summary: item.summary || '(No Title)',
    description: item.description || '',
    start: item.start?.dateTime || item.start?.date || '',
    end: item.end?.dateTime || item.end?.date || '',
    location: item.location || ''
  }));
}

export async function createCalendarEvent(
  token: string,
  summary: string,
  startISO: string,
  endISO: string,
  description?: string,
  location?: string
): Promise<CalendarEvent> {
  const url = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
  const data = await googleFetch(url, token, {
    method: 'POST',
    body: JSON.stringify({
      summary,
      description,
      location,
      start: { dateTime: startISO },
      end: { dateTime: endISO }
    })
  });

  return {
    id: data.id,
    summary: data.summary,
    description: data.description,
    start: data.start?.dateTime || data.start?.date || '',
    end: data.end?.dateTime || data.end?.date || '',
    location: data.location
  };
}

// ==========================================
// 5. GOOGLE DOCS API (v1)
// ==========================================

export async function createGoogleDoc(token: string, title: string): Promise<any> {
  const url = 'https://docs.googleapis.com/v1/documents';
  return googleFetch(url, token, {
    method: 'POST',
    body: JSON.stringify({ title })
  });
}

export async function getGoogleDocContent(token: string, documentId: string): Promise<{ title: string; content: string }> {
  const url = `https://docs.googleapis.com/v1/documents/${documentId}`;
  const data = await googleFetch(url, token);

  const title = data.title || 'Untitled Document';

  // Extract text from document structure
  let extractedText = '';
  if (data.body && data.body.content) {
    for (const item of data.body.content) {
      if (item.paragraph && item.paragraph.elements) {
        for (const element of item.paragraph.elements) {
          if (element.textRun && element.textRun.content) {
            extractedText += element.textRun.content;
          }
        }
      }
    }
  }

  return { title, content: extractedText };
}

export async function appendTextToGoogleDoc(token: string, documentId: string, text: string): Promise<any> {
  const url = `https://docs.googleapis.com/v1/documents/${documentId}:batchUpdate`;
  return googleFetch(url, token, {
    method: 'POST',
    body: JSON.stringify({
      requests: [
        {
          insertText: {
            text: text,
            location: {
              index: 1 // Insert at index 1 (beginning of body)
            }
          }
        }
      ]
    })
  });
}

// ==========================================
// 6. GOOGLE FORMS API (v1)
// ==========================================

export interface GoogleForm {
  formId: string;
  info: {
    title: string;
    description?: string;
    documentTitle?: string;
  };
  responderUri?: string;
  items?: GoogleFormItem[];
}

export interface GoogleFormItem {
  itemId: string;
  title?: string;
  description?: string;
  questionItem?: {
    question: {
      questionId: string;
      required?: boolean;
      choiceQuestion?: {
        type: 'RADIO' | 'CHECKBOX' | 'DROP_DOWN' | string;
        options: { value: string }[];
      };
    };
  };
}

export interface GoogleFormResponse {
  responseId: string;
  createTime: string;
  lastSubmittedTime: string;
  answers?: {
    [questionId: string]: {
      questionId: string;
      textAnswers: {
        answers: { value: string }[];
      };
    };
  };
}

// Lists Forms in Drive
export async function listGoogleForms(token: string, search?: string): Promise<WorkspaceFile[]> {
  let url = "https://www.googleapis.com/drive/v3/files?q=mimeType='application/vnd.google-apps.form' and trashed=false&fields=files(id,name,mimeType,webViewLink,iconLink,modifiedTime)&pageSize=30&orderBy=modifiedTime desc";
  if (search) {
    const safeSearch = search.replace(/'/g, "\\'");
    url = `https://www.googleapis.com/drive/v3/files?q=mimeType='application/vnd.google-apps.form' and name contains '${safeSearch}' and trashed=false&fields=files(id,name,mimeType,webViewLink,iconLink,modifiedTime)&pageSize=30&orderBy=modifiedTime desc`;
  }
  const data = await googleFetch(url, token);
  return data.files || [];
}

// Fetches detailed Form structure
export async function getGoogleForm(token: string, formId: string): Promise<GoogleForm> {
  const url = `https://forms.googleapis.com/v1/forms/${formId}`;
  return googleFetch(url, token);
}

// Fetches Form Responses
export async function getGoogleFormResponses(token: string, formId: string): Promise<GoogleFormResponse[]> {
  const url = `https://forms.googleapis.com/v1/forms/${formId}/responses`;
  try {
    const data = await googleFetch(url, token);
    return data.responses || [];
  } catch (err) {
    if (isWorkspaceAuthError(err)) throw err;
    console.warn("Failed to fetch form responses. Check permissions or form settings.", err);
    return [];
  }
}

// Creates a Form with basic info
export async function createGoogleForm(token: string, title: string, description?: string): Promise<GoogleForm> {
  const url = 'https://forms.googleapis.com/v1/forms';
  const newForm = await googleFetch(url, token, {
    method: 'POST',
    body: JSON.stringify({
      info: {
        title,
        description
      }
    })
  });

  // Add a default feedback question
  try {
    const updateUrl = `https://forms.googleapis.com/v1/forms/${newForm.formId}:batchUpdate`;
    await googleFetch(updateUrl, token, {
      method: 'POST',
      body: JSON.stringify({
        requests: [
          {
            createItem: {
              item: {
                title: 'Feedback Rating',
                description: 'Please rate your experience with NEOXZ Core',
                questionItem: {
                  question: {
                    required: true,
                    choiceQuestion: {
                      type: 'RADIO',
                      options: [
                        { value: 'Excellent (Sovereign Tier)' },
                        { value: 'Good' },
                        { value: 'Average' },
                        { value: 'Needs Improvement' }
                      ]
                    }
                  }
                }
              },
              location: { index: 0 }
            }
          }
        ]
      })
    });
  } catch (err) {
    console.warn("Could not add initial default question to new form:", err);
  }

  return getGoogleForm(token, newForm.formId);
}

// ==========================================
// 7. GOOGLE KEEP API (v1)
// ==========================================

export interface KeepNote {
  name: string; // "notes/..."
  title?: string;
  body?: {
    text?: {
      text?: string;
    };
  };
}

function getLocalKeepNotes(): KeepNote[] {
  const local = localStorage.getItem('neoxz_fallback_keep_notes');
  if (local) {
    const parsed = safeJsonParse<KeepNote[] | null>(local, null);
    if (Array.isArray(parsed)) return parsed;
  }
  const defaultNotes: KeepNote[] = [
    {
      name: 'notes/local-note-1',
      title: 'NEOXZ Engineering Sovereign Mesh Proposal',
      body: { text: { text: 'To implement Background Handshake direct protocol validating bank endpoints autonomously.' } }
    },
    {
      name: 'notes/local-note-2',
      title: 'Wise Ledger Access Keys',
      body: { text: { text: 'Group settlement 73418856 active and validated for cross-border node payments.' } }
    }
  ];
  safeLocalStorageSet('neoxz_fallback_keep_notes', defaultNotes);
  return defaultNotes;
}

// Lists Keep Notes (skips remote call cleanly when no Google OAuth token is active)
export async function listKeepNotes(token: string): Promise<KeepNote[]> {
  if (!isValidGoogleAccessToken(token)) {
    return getLocalKeepNotes();
  }
  const url = 'https://keep.googleapis.com/v1/notes';
  try {
    const data = await googleFetch(url, token);
    return data.notes || [];
  } catch (err: any) {
    console.warn("Google Keep API unavailable, using local Keep storage.", err?.message || err);
    return getLocalKeepNotes();
  }
}

// Creates Keep Note (with API / Local fallback)
export async function createKeepNote(token: string, title: string, text: string): Promise<KeepNote> {
  if (isValidGoogleAccessToken(token)) {
    const url = 'https://keep.googleapis.com/v1/notes';
    try {
      return await googleFetch(url, token, {
        method: 'POST',
        body: JSON.stringify({
          title,
          body: {
            text: {
              text
            }
          }
        })
      });
    } catch (err: any) {
      console.warn("Keep note remote creation failed, saving locally.", err?.message || err);
    }
  }
  const notes = getLocalKeepNotes();
  const newNote: KeepNote = {
    name: `notes/local-note-${Date.now()}`,
    title,
    body: { text: { text } }
  };
  notes.unshift(newNote);
  localStorage.setItem('neoxz_fallback_keep_notes', JSON.stringify(notes));
  return newNote;
}

// Deletes Keep Note
export async function deleteKeepNote(token: string, noteName: string): Promise<void> {
  if (isValidGoogleAccessToken(token) && !noteName.startsWith('notes/local-')) {
    const url = `https://keep.googleapis.com/v1/${noteName}`;
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const response = await fetch(url, { method: 'DELETE', headers });
      if (response.status === 401) {
        clearWorkspaceAccessToken();
      }
      if (response.ok) return;
    } catch (err: any) {
      console.warn("Keep remote delete failed, removing from local storage.", err?.message || err);
    }
  }
  const notes = getLocalKeepNotes();
  const filtered = notes.filter(n => n.name !== noteName);
  localStorage.setItem('neoxz_fallback_keep_notes', JSON.stringify(filtered));
}

// ==========================================
// 8. GOOGLE PEOPLE API (v1) - CONTACTS
// ==========================================

export interface PersonContact {
  resourceName: string;
  etag: string;
  names?: {
    displayName?: string;
    familyName?: string;
    givenName?: string;
  }[];
  emailAddresses?: {
    value: string;
    type?: string;
    formattedType?: string;
  }[];
  phoneNumbers?: {
    value: string;
    type?: string;
    formattedType?: string;
  }[];
  organizations?: {
    name?: string;
    title?: string;
  }[];
}

function getLocalContacts(): PersonContact[] {
  const local = localStorage.getItem('neoxz_fallback_contacts');
  if (local) {
    const parsed = safeJsonParse<PersonContact[] | null>(local, null);
    if (Array.isArray(parsed)) return parsed;
  }
  const defaultContacts: PersonContact[] = [
    {
      resourceName: 'people/c1',
      etag: '1',
      names: [{ displayName: 'Neil Balog', givenName: 'Neil', familyName: 'Balog' }],
      emailAddresses: [{ value: 'neilbalog07@gmail.com', type: 'home', formattedType: 'Home' }],
      phoneNumbers: [{ value: '+63 917 123 4567', type: 'mobile', formattedType: 'Mobile' }],
      organizations: [{ name: 'NEOXZ Engineering Inc', title: 'Managing Director' }]
    }
  ];
  safeLocalStorageSet('neoxz_fallback_contacts', defaultContacts);
  return defaultContacts;
}

export async function listGoogleContacts(token: string): Promise<PersonContact[]> {
  if (!isValidGoogleAccessToken(token)) {
    return getLocalContacts();
  }
  const url = 'https://people.googleapis.com/v1/people/me/connections?personFields=names,emailAddresses,phoneNumbers,organizations&pageSize=100';
  try {
    const data = await googleFetch(url, token);
    return data.connections || [];
  } catch (err: any) {
    console.warn("Google Contacts API unavailable, loading local contact list.", err?.message || err);
    return getLocalContacts();
  }
}

export async function createGoogleContact(
  token: string,
  givenName: string,
  familyName: string,
  email: string,
  phone: string,
  company?: string,
  jobTitle?: string
): Promise<PersonContact> {
  if (isValidGoogleAccessToken(token)) {
    const url = 'https://people.googleapis.com/v1/people:createContact';
    const body: any = {
      names: [{ givenName, familyName }]
    };
    if (email) {
      body.emailAddresses = [{ value: email, type: 'work' }];
    }
    if (phone) {
      body.phoneNumbers = [{ value: phone, type: 'mobile' }];
    }
    if (company || jobTitle) {
      body.organizations = [{ name: company || '', title: jobTitle || '' }];
    }

    try {
      return await googleFetch(url, token, {
        method: 'POST',
        body: JSON.stringify(body)
      });
    } catch (err: any) {
      console.warn("Remote contact creation failed, saving locally.", err?.message || err);
    }
  }

  const contacts = getLocalContacts();
  const newContact: PersonContact = {
    resourceName: `people/c${Date.now()}`,
    etag: String(Date.now()),
    names: [{ displayName: `${givenName} ${familyName}`.trim(), givenName, familyName }],
    emailAddresses: email ? [{ value: email, type: 'work', formattedType: 'Work' }] : [],
    phoneNumbers: phone ? [{ value: phone, type: 'mobile', formattedType: 'Mobile' }] : [],
    organizations: (company || jobTitle) ? [{ name: company, title: jobTitle }] : []
  };
  contacts.unshift(newContact);
  localStorage.setItem('neoxz_fallback_contacts', JSON.stringify(contacts));
  return newContact;
}

export async function deleteGoogleContact(token: string, resourceName: string): Promise<void> {
  if (isValidGoogleAccessToken(token) && !resourceName.startsWith('people/c')) {
    const url = `https://people.googleapis.com/v1/${resourceName}:deleteContact`;
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const response = await fetch(url, { method: 'DELETE', headers });
      if (response.status === 401) {
        clearWorkspaceAccessToken();
      }
      if (response.ok) return;
    } catch (err: any) {
      console.warn("Remote contact delete failed, removing from local storage.", err?.message || err);
    }
  }
  const contacts = getLocalContacts();
  const filtered = contacts.filter(c => c.resourceName !== resourceName);
  localStorage.setItem('neoxz_fallback_contacts', JSON.stringify(filtered));
}

// ==========================================
// 9. GOOGLE TASKS API (v1)
// ==========================================

export interface TaskList {
  id: string;
  title: string;
  updated?: string;
}

export interface GoogleTask {
  id: string;
  title: string;
  notes?: string;
  status: 'needsAction' | 'completed';
  due?: string;
  completed?: string;
  updated?: string;
}

function getLocalTaskLists(): TaskList[] {
  const local = localStorage.getItem('neoxz_fallback_tasklists');
  if (local) {
    const parsed = safeJsonParse<TaskList[] | null>(local, null);
    if (Array.isArray(parsed)) return parsed;
  }
  const defaultLists: TaskList[] = [
    { id: 'list-1', title: 'NEOXZ Sovereign Tasks' },
    { id: 'list-2', title: 'Wise Direct Settlements' }
  ];
  safeLocalStorageSet('neoxz_fallback_tasklists', defaultLists);
  return defaultLists;
}

function getLocalTasksForList(listId: string): GoogleTask[] {
  const key = `neoxz_fallback_tasks_${listId}`;
  const local = localStorage.getItem(key);
  if (local) {
    const parsed = safeJsonParse<GoogleTask[] | null>(local, null);
    if (Array.isArray(parsed)) return parsed;
  }
  const defaultTasks: GoogleTask[] = listId === 'list-1' ? [
    { id: 'task-1', title: 'Validate DSS Background Handshake protocol', notes: 'Verify sub-second settlement direct loops', status: 'needsAction' },
    { id: 'task-2', title: 'Setup Jotform production bridge', notes: 'Using Jotform App Builder endpoints', status: 'completed' }
  ] : [
    { id: 'task-3', title: 'Verify Wise group 73418856', notes: 'Connect and query payout ledgers', status: 'needsAction' }
  ];
  safeLocalStorageSet(key, defaultTasks);
  return defaultTasks;
}

// Lists task lists
export async function listGoogleTaskLists(token: string): Promise<TaskList[]> {
  if (!isValidGoogleAccessToken(token)) {
    return getLocalTaskLists();
  }
  const url = 'https://tasks.googleapis.com/tasks/v1/users/@me/lists';
  try {
    const data = await googleFetch(url, token);
    return data.items || [];
  } catch (err: any) {
    console.warn("Google Tasks list unavailable, loading local fallback list.", err?.message || err);
    return getLocalTaskLists();
  }
}

// List tasks inside list
export async function listGoogleTasks(token: string, listId: string): Promise<GoogleTask[]> {
  if (!isValidGoogleAccessToken(token)) {
    return getLocalTasksForList(listId);
  }
  const url = `https://tasks.googleapis.com/tasks/v1/lists/${listId}/tasks?showCompleted=true&showHidden=true`;
  try {
    const data = await googleFetch(url, token);
    return data.items || [];
  } catch (err: any) {
    console.warn(`Google Tasks for list ${listId} unavailable, loading local fallback tasks.`, err?.message || err);
    return getLocalTasksForList(listId);
  }
}

// Creates a Task List
export async function createGoogleTaskList(token: string, title: string): Promise<TaskList> {
  if (isValidGoogleAccessToken(token)) {
    const url = 'https://tasks.googleapis.com/tasks/v1/users/@me/lists';
    try {
      return await googleFetch(url, token, {
        method: 'POST',
        body: JSON.stringify({ title })
      });
    } catch (err: any) {
      console.warn("TaskList remote creation failed, saving locally.", err?.message || err);
    }
  }
  const lists = getLocalTaskLists();
  const newList: TaskList = {
    id: `list-${Date.now()}`,
    title,
    updated: new Date().toISOString()
  };
  lists.push(newList);
  localStorage.setItem('neoxz_fallback_tasklists', JSON.stringify(lists));
  return newList;
}

// Creates a Task inside a Task List
export async function createGoogleTask(token: string, listId: string, title: string, notes?: string, due?: string): Promise<GoogleTask> {
  if (isValidGoogleAccessToken(token)) {
    const url = `https://tasks.googleapis.com/tasks/v1/lists/${listId}/tasks`;
    try {
      return await googleFetch(url, token, {
        method: 'POST',
        body: JSON.stringify({
          title,
          notes,
          status: 'needsAction',
          due: due ? new Date(due).toISOString() : undefined
        })
      });
    } catch (err: any) {
      console.warn("Task remote creation failed, saving locally.", err?.message || err);
    }
  }
  const tasks = getLocalTasksForList(listId);
  const newTask: GoogleTask = {
    id: `task-${Date.now()}`,
    title,
    notes,
    status: 'needsAction',
    due: due ? new Date(due).toISOString() : undefined,
    updated: new Date().toISOString()
  };
  tasks.unshift(newTask);
  localStorage.setItem(`neoxz_fallback_tasks_${listId}`, JSON.stringify(tasks));
  return newTask;
}

// Updates / Completes a Task
export async function updateGoogleTask(token: string, listId: string, taskId: string, task: Partial<GoogleTask>): Promise<GoogleTask> {
  if (isValidGoogleAccessToken(token)) {
    const url = `https://tasks.googleapis.com/tasks/v1/lists/${listId}/tasks/${taskId}`;
    try {
      return await googleFetch(url, token, {
        method: 'PATCH',
        body: JSON.stringify(task)
      });
    } catch (err: any) {
      console.warn("Task remote update failed, updating local storage.", err?.message || err);
    }
  }
  const tasks = getLocalTasksForList(listId);
  const idx = tasks.findIndex(t => t.id === taskId);
  if (idx !== -1) {
    tasks[idx] = { ...tasks[idx], ...task };
    localStorage.setItem(`neoxz_fallback_tasks_${listId}`, JSON.stringify(tasks));
    return tasks[idx];
  }
  throw new Error('Task not found in local storage.');
}

// Deletes a Task
export async function deleteGoogleTask(token: string, listId: string, taskId: string): Promise<void> {
  if (isValidGoogleAccessToken(token) && !taskId.startsWith('task-')) {
    const url = `https://tasks.googleapis.com/tasks/v1/lists/${listId}/tasks/${taskId}`;
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const response = await fetch(url, { method: 'DELETE', headers });
      if (response.status === 401) {
        clearWorkspaceAccessToken();
      }
      if (response.ok) return;
    } catch (err: any) {
      console.warn("Task remote deletion failed, removing locally.", err?.message || err);
    }
  }
  const tasks = getLocalTasksForList(listId);
  const filtered = tasks.filter(t => t.id !== taskId);
  localStorage.setItem(`neoxz_fallback_tasks_${listId}`, JSON.stringify(filtered));
}
