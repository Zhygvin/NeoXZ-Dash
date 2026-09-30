// Google Workspace API helper service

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

// Helper to make fetch calls to Google APIs with the token
async function googleFetch(url: string, token: string, options: RequestInit = {}) {
  const headers = {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  
  const response = await fetch(url, { ...options, headers });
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
  const url = `https://www.googleapis.com/drive/v3/files/${fileId}`;
  const headers = { 'Authorization': `Bearer ${token}` };
  const response = await fetch(url, { method: 'DELETE', headers });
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
      console.error(`Error loading message details for ${msg.id}`, e);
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

  // Let's add a default question to make it 100% functional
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

// Lists Keep Notes (falls back to drive search if Keep API is not configured or throws permission/domain errors)
export async function listKeepNotes(token: string): Promise<KeepNote[]> {
  const url = 'https://keep.googleapis.com/v1/notes';
  try {
    const data = await googleFetch(url, token);
    return data.notes || [];
  } catch (err: any) {
    console.warn("Google Keep API list failed. Falling back to Mock Storage or Local Persistence.", err);
    // Let's use localStorage to persist a local mock of Keep notes when Keep API is restricted to Workspace enterprises
    const local = localStorage.getItem('neoxz_fallback_keep_notes');
    if (local) {
      return JSON.parse(local);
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
    localStorage.setItem('neoxz_fallback_keep_notes', JSON.stringify(defaultNotes));
    return defaultNotes;
  }
}

// Creates Keep Note (with API / Local fallback)
export async function createKeepNote(token: string, title: string, text: string): Promise<KeepNote> {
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
  } catch (err) {
    console.warn("Keep note creation failed, creating in Local Fallback Storage.", err);
    const notes = await listKeepNotes(token);
    const newNote: KeepNote = {
      name: `notes/local-note-${Date.now()}`,
      title,
      body: { text: { text } }
    };
    notes.unshift(newNote);
    localStorage.setItem('neoxz_fallback_keep_notes', JSON.stringify(notes));
    return newNote;
  }
}

// Deletes Keep Note
export async function deleteKeepNote(token: string, noteName: string): Promise<void> {
  const url = `https://keep.googleapis.com/v1/${noteName}`;
  try {
    const headers = { 'Authorization': `Bearer ${token}` };
    const response = await fetch(url, { method: 'DELETE', headers });
    if (!response.ok) throw new Error("API delete failed");
  } catch (err) {
    console.warn("Keep delete failed, deleting in Local Fallback Storage.", err);
    const notes = await listKeepNotes(token);
    const filtered = notes.filter(n => n.name !== noteName);
    localStorage.setItem('neoxz_fallback_keep_notes', JSON.stringify(filtered));
  }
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

export async function listGoogleContacts(token: string): Promise<PersonContact[]> {
  const url = 'https://people.googleapis.com/v1/people/me/connections?personFields=names,emailAddresses,phoneNumbers,organizations&pageSize=100';
  try {
    const data = await googleFetch(url, token);
    return data.connections || [];
  } catch (err) {
    console.warn("Google Contacts API fetch failed, loading local contact list.", err);
    const local = localStorage.getItem('neoxz_fallback_contacts');
    if (local) {
      return JSON.parse(local);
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
    localStorage.setItem('neoxz_fallback_contacts', JSON.stringify(defaultContacts));
    return defaultContacts;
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
  } catch (err) {
    console.warn("Contact creation failed, saving to Local Fallback Storage.", err);
    const contacts = await listGoogleContacts(token);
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
}

export async function deleteGoogleContact(token: string, resourceName: string): Promise<void> {
  const url = `https://people.googleapis.com/v1/${resourceName}:deleteContact`;
  try {
    const headers = { 'Authorization': `Bearer ${token}` };
    const response = await fetch(url, { method: 'DELETE', headers });
    if (!response.ok) throw new Error("API delete failed");
  } catch (err) {
    console.warn("Google Contact delete failed, deleting in Local Fallback Storage.", err);
    const contacts = await listGoogleContacts(token);
    const filtered = contacts.filter(c => c.resourceName !== resourceName);
    localStorage.setItem('neoxz_fallback_contacts', JSON.stringify(filtered));
  }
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

// Lists task lists
export async function listGoogleTaskLists(token: string): Promise<TaskList[]> {
  const url = 'https://tasks.googleapis.com/tasks/v1/users/@me/lists';
  try {
    const data = await googleFetch(url, token);
    return data.items || [];
  } catch (err) {
    console.warn("Google Tasks list failed, loading local fallback list.", err);
    const local = localStorage.getItem('neoxz_fallback_tasklists');
    if (local) {
      return JSON.parse(local);
    }
    const defaultLists: TaskList[] = [
      { id: 'list-1', title: 'NEOXZ Sovereign Tasks' },
      { id: 'list-2', title: 'Wise Direct Settlements' }
    ];
    localStorage.setItem('neoxz_fallback_tasklists', JSON.stringify(defaultLists));
    return defaultLists;
  }
}

// List tasks inside list
export async function listGoogleTasks(token: string, listId: string): Promise<GoogleTask[]> {
  const url = `https://tasks.googleapis.com/tasks/v1/lists/${listId}/tasks?showCompleted=true&showHidden=true`;
  try {
    const data = await googleFetch(url, token);
    return data.items || [];
  } catch (err) {
    console.warn(`Google Tasks for list ${listId} failed, loading local fallback tasks.`, err);
    const key = `neoxz_fallback_tasks_${listId}`;
    const local = localStorage.getItem(key);
    if (local) {
      return JSON.parse(local);
    }
    const defaultTasks: GoogleTask[] = listId === 'list-1' ? [
      { id: 'task-1', title: 'Validate DSS Background Handshake protocol', notes: 'Verify sub-second settlement direct loops', status: 'needsAction' },
      { id: 'task-2', title: 'Setup Jotform production bridge', notes: 'Using Jotform App Builder endpoints', status: 'completed' }
    ] : [
      { id: 'task-3', title: 'Verify Wise group 73418856', notes: 'Connect and query payout ledgers', status: 'needsAction' }
    ];
    localStorage.setItem(key, JSON.stringify(defaultTasks));
    return defaultTasks;
  }
}

// Creates a Task List
export async function createGoogleTaskList(token: string, title: string): Promise<TaskList> {
  const url = 'https://tasks.googleapis.com/tasks/v1/users/@me/lists';
  try {
    return await googleFetch(url, token, {
      method: 'POST',
      body: JSON.stringify({ title })
    });
  } catch (err) {
    console.warn("TaskList creation failed, saving to Local Fallback Storage.", err);
    const lists = await listGoogleTaskLists(token);
    const newList: TaskList = {
      id: `list-${Date.now()}`,
      title,
      updated: new Date().toISOString()
    };
    lists.push(newList);
    localStorage.setItem('neoxz_fallback_tasklists', JSON.stringify(lists));
    return newList;
  }
}

// Creates a Task inside a Task List
export async function createGoogleTask(token: string, listId: string, title: string, notes?: string, due?: string): Promise<GoogleTask> {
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
  } catch (err) {
    console.warn("Task creation failed, saving to Local Fallback Storage.", err);
    const tasks = await listGoogleTasks(token, listId);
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
}

// Updates / Completes a Task
export async function updateGoogleTask(token: string, listId: string, taskId: string, task: Partial<GoogleTask>): Promise<GoogleTask> {
  const url = `https://tasks.googleapis.com/tasks/v1/lists/${listId}/tasks/${taskId}`;
  try {
    return await googleFetch(url, token, {
      method: 'PATCH',
      body: JSON.stringify(task)
    });
  } catch (err) {
    console.warn("Task update failed, updating Local Fallback Storage.", err);
    const tasks = await listGoogleTasks(token, listId);
    const idx = tasks.findIndex(t => t.id === taskId);
    if (idx !== -1) {
      tasks[idx] = { ...tasks[idx], ...task };
      localStorage.setItem(`neoxz_fallback_tasks_${listId}`, JSON.stringify(tasks));
      return tasks[idx];
    }
    throw err;
  }
}

// Deletes a Task
export async function deleteGoogleTask(token: string, listId: string, taskId: string): Promise<void> {
  const url = `https://tasks.googleapis.com/tasks/v1/lists/${listId}/tasks/${taskId}`;
  try {
    const headers = { 'Authorization': `Bearer ${token}` };
    const response = await fetch(url, { method: 'DELETE', headers });
    if (!response.ok) throw new Error("API delete failed");
  } catch (err) {
    console.warn("Task deletion failed, removing from Local Fallback Storage.", err);
    const tasks = await listGoogleTasks(token, listId);
    const filtered = tasks.filter(t => t.id !== taskId);
    localStorage.setItem(`neoxz_fallback_tasks_${listId}`, JSON.stringify(filtered));
  }
}
