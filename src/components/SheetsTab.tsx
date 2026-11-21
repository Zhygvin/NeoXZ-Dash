import React, { useState, useEffect } from 'react';
import { 
  FileSpreadsheet, Plus, Play, RefreshCw, Layers, Table, Send, CheckCircle, Database, ExternalLink, Zap, ArrowRight 
} from 'lucide-react';
import { listDriveFiles, createSpreadsheet, readSpreadsheetValues, appendSpreadsheetValues, isWorkspaceAuthError, WorkspaceFile } from '../lib/workspace';
import { isValidGoogleAccessToken } from '../lib/firebase';
import WorkspaceAuthBanner from './WorkspaceAuthBanner';

interface SheetsTabProps {
  token: string;
  onNavigateToLooker?: () => void;
}

export default function SheetsTab({ token, onNavigateToLooker }: SheetsTabProps) {
  const [spreadsheets, setSpreadsheets] = useState<WorkspaceFile[]>([]);
  const [selectedSheetId, setSelectedSheetId] = useState<string>('');
  const [loadingList, setLoadingList] = useState(false);
  
  // Sheet Data State
  const [sheetData, setSheetData] = useState<string[][]>([]);
  const [rangeInput, setRangeInput] = useState('Sheet1!A1:E20');
  const [loadingValues, setLoadingValues] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Create Spreadsheet State
  const [isCreating, setIsCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Append Form State
  const [col1, setCol1] = useState('');
  const [col2, setCol2] = useState('');
  const [col3, setCol3] = useState('');
  const [col4, setCol4] = useState('');
  const [isAppending, setIsAppending] = useState(false);

  const hasGoogleAuth = isValidGoogleAccessToken(token);

  // Load spreadsheet files from user's Drive so they can select one
  const loadSpreadsheetsList = async () => {
    if (!isValidGoogleAccessToken(token)) {
      setSpreadsheets([]);
      setSelectedSheetId('');
      setSheetData([]);
      setError(null);
      setLoadingList(false);
      return;
    }
    setLoadingList(true);
    setError(null);
    try {
      const allFiles = await listDriveFiles(token);
      const filtered = allFiles.filter(f => f.mimeType === 'application/vnd.google-apps.spreadsheet');
      setSpreadsheets(filtered);
      if (filtered.length > 0 && !selectedSheetId) {
        setSelectedSheetId(filtered[0].id);
      }
    } catch (err: any) {
      if (isWorkspaceAuthError(err)) {
        console.warn('Sheets authorization required:', err.message);
        setError(null);
      } else {
        console.error(err);
        setError('Failed to scan spreadsheets list.');
      }
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    loadSpreadsheetsList();
  }, [token]);

  // Load active spreadsheet values
  const loadSheetValues = async () => {
    if (!selectedSheetId || !isValidGoogleAccessToken(token)) return;
    setLoadingValues(true);
    setError(null);
    try {
      const values = await readSpreadsheetValues(token, selectedSheetId, rangeInput);
      setSheetData(values);
    } catch (err: any) {
      if (isWorkspaceAuthError(err)) {
        console.warn('Sheets read authorization required:', err.message);
        setSheetData([]);
        setError(null);
        return;
      }
      console.error(err);
      // Attempt range fallback if user has custom tab names
      if (rangeInput.startsWith('Sheet1')) {
        try {
          // Fallback to reading first 10 rows of whatever is the default first sheet (using simple range like A1:E20)
          const fallbackValues = await readSpreadsheetValues(token, selectedSheetId, 'A1:E20');
          setSheetData(fallbackValues);
          setRangeInput('A1:E20');
          return;
        } catch (e2) {}
      }
      setError('Failed to load cell values. Please confirm range spelling (e.g. Sheet1!A1:E20).');
    } finally {
      setLoadingValues(false);
    }
  };

  useEffect(() => {
    if (selectedSheetId) {
      loadSheetValues();
    }
  }, [selectedSheetId]);

  // Create Spreadsheet action
  const handleCreateSpreadsheet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setIsCreating(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const created = await createSpreadsheet(token, newTitle);
      setNewTitle('');
      setSuccessMsg(`Spreadsheet "${created.properties?.title || 'New Sheet'}" initiated successfully!`);
      // Reload lists and select the newly created sheet
      const allFiles = await listDriveFiles(token);
      const filtered = allFiles.filter(f => f.mimeType === 'application/vnd.google-apps.spreadsheet');
      setSpreadsheets(filtered);
      if (created.spreadsheetId) {
        setSelectedSheetId(created.spreadsheetId);
      }
    } catch (err: any) {
      console.error(err);
      setError('Creation failed: ' + err.message);
    } finally {
      setIsCreating(false);
    }
  };

  // Append data action
  const handleAppendRow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSheetId) {
      setError('Select a target spreadsheet first.');
      return;
    }
    setIsAppending(true);
    setError(null);
    
    // Values to append: timestamp + 3 columns
    const row = [new Date().toISOString(), col1, col2, col3, col4];
    
    try {
      // Append to the active sheet
      // We read spreadsheet name or append to first matching column
      const targetRange = rangeInput.split('!')[0] || 'Sheet1';
      await appendSpreadsheetValues(token, selectedSheetId, `${targetRange}!A:E`, row);
      
      // Reset inputs
      setCol1('');
      setCol2('');
      setCol3('');
      setCol4('');
      
      // Reload cells view
      await loadSheetValues();
    } catch (err: any) {
      console.error(err);
      setError('Failed to append row: ' + err.message);
    } finally {
      setIsAppending(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header and Info */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
            Google Sheets Database Terminal
          </h2>
          <p className="text-xs text-gray-400 mt-1">Interlock database rows with spreadsheets as fully functional structured records.</p>
        </div>

        {onNavigateToLooker && (
          <button
            onClick={onNavigateToLooker}
            className="px-3.5 py-2 rounded-xl text-xs font-mono font-medium bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-300 border border-indigo-500/40 transition-colors flex items-center gap-2 cursor-pointer self-start md:self-auto shadow-md"
          >
            <Database className="w-3.5 h-3.5 text-indigo-400" />
            Open Looker Connected Sheets Cockpit
            <ArrowRight className="w-3 h-3" />
          </button>
        )}
      </div>

      {!hasGoogleAuth && (
        <WorkspaceAuthBanner
          serviceName="Google Sheets"
          description="Sign in with Google to inspect spreadsheets, read cell ranges, and append ledger rows."
        />
      )}

      {/* Looker Connected Sheets Enterprise Integration Card */}
      <div className="p-4 bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-indigo-500/30 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-mono">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              LOOKER BI CONNECTORS ACTIVE
            </span>
            <span className="text-slate-400 text-[11px]">
              docs.cloud.google.com/looker/docs/connected-sheets
            </span>
          </div>
          <p className="text-slate-300 text-[11px]">
            Connected Sheets enables direct querying of LookML models (e.g. DSS settlement ledger, billing compliance) with in-memory BigQuery BI Engine acceleration (~34ms latency).
          </p>
        </div>
        {onNavigateToLooker && (
          <button
            onClick={onNavigateToLooker}
            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer self-start sm:self-auto"
          >
            Manage Looker Models &amp; Automations
            <ArrowRight className="w-3 h-3" />
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-xs text-red-400">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 text-xs text-emerald-400 flex items-center gap-2">
          <CheckCircle className="w-4 h-4" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Primary Config Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Creation and Selection Panel */}
        <div className="space-y-6">
          
          {/* Create Spreadsheet form */}
          <div className="glass-panel border border-white/10 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono border-b border-white/5 pb-2">
              INITIATE NEW LEDGER
            </h3>
            <form onSubmit={handleCreateSpreadsheet} className="space-y-4">
              <div>
                <label className="block text-xs text-gray-400 font-mono mb-1.5">SPREADSHEET TITLE</label>
                <input
                  type="text"
                  placeholder="e.g., Q3 Operations Matrix"
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 font-mono"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isCreating}
                className="w-full bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-lg py-2 px-4 text-xs font-semibold tracking-wider font-mono uppercase flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {isCreating ? 'Spinning ledger...' : 'Deploy Spreadsheet'}
              </button>
            </form>
          </div>

          {/* Select Sheet & Set Range */}
          <div className="glass-panel border border-white/10 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono border-b border-white/5 pb-2">
              TARGET SHEET CONFIG
            </h3>
            
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-gray-400 font-mono mb-1.5">SELECT LEDGER FILE</label>
                <select
                  value={selectedSheetId}
                  onChange={e => setSelectedSheetId(e.target.value)}
                  className="w-full bg-[#0d0d0d] border border-white/15 rounded-lg p-2.5 text-xs text-gray-300 focus:outline-none focus:border-emerald-500 font-mono"
                  disabled={loadingList}
                >
                  <option value="">-- Choose Spreadsheet --</option>
                  {spreadsheets.map(sheet => (
                    <option key={sheet.id} value={sheet.id}>
                      {sheet.name}
                    </option>
                  ))}
                </select>
                {loadingList && <span className="text-[10px] text-gray-500 font-mono">Indexing storage nodes...</span>}
              </div>

              <div>
                <label className="block text-xs text-gray-400 font-mono mb-1.5">READ CELL RANGE</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={rangeInput}
                    onChange={e => setRangeInput(e.target.value)}
                    className="flex-1 bg-white/5 border border-white/10 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                    placeholder="Sheet1!A1:E20"
                  />
                  <button
                    onClick={loadSheetValues}
                    className="p-2 bg-white/5 border border-white/10 hover:bg-white/10 text-gray-300 hover:text-white rounded-lg transition-colors cursor-pointer"
                    title="Refresh Data Grid"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingValues ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Cells Grid View (Right columns) */}
        <div className="lg:col-span-2 glass-panel border border-white/10 rounded-xl p-5 flex flex-col min-h-[300px] space-y-4">
          <div className="flex justify-between items-center border-b border-white/5 pb-2">
            <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono flex items-center gap-2">
              <Table className="w-4 h-4 text-emerald-400" />
              Cells Grid Monitor
            </h3>
            <span className="text-[10px] font-mono text-gray-500">RANGE: {rangeInput}</span>
          </div>

          {/* Cell table content */}
          <div className="flex-1 overflow-x-auto min-h-[200px]">
            {loadingValues ? (
              <div className="h-full flex flex-col items-center justify-center gap-3 py-12">
                <div className="w-6 h-6 rounded-full border-2 border-emerald-500/30 border-t-emerald-400 animate-spin" />
                <span className="text-xs font-mono text-gray-500 tracking-widest uppercase">READING CELLS BUFFER...</span>
              </div>
            ) : sheetData.length > 0 ? (
              <table className="w-full text-left border-collapse border border-white/10">
                <thead>
                  <tr className="bg-white/5 border-b border-white/10 text-[10px] tracking-wider text-gray-400 font-mono uppercase">
                    {sheetData[0].map((cell, idx) => (
                      <th key={idx} className="p-2 border-r border-white/15 min-w-[100px]">{cell || `COL ${idx + 1}`}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-[11px] font-mono text-gray-300">
                  {sheetData.slice(1).map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-white/5 transition-colors">
                      {sheetData[0].map((_, cIdx) => (
                        <td key={cIdx} className="p-2 border-r border-white/10 max-w-[150px] truncate" title={row[cIdx] || ''}>
                          {row[cIdx] || ''}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="h-full flex flex-col items-center justify-center py-12 text-gray-500 text-xs font-mono">
                Select a spreadsheet ledger to load dynamic cells.
              </div>
            )}
          </div>

          {/* Append Row form below grid */}
          {selectedSheetId && (
            <div className="border-t border-white/10 pt-4 mt-auto">
              <h4 className="text-xs font-semibold text-white tracking-wider uppercase font-mono mb-3">
                APPEND DATA TRANSACTION ROW
              </h4>
              <form onSubmit={handleAppendRow} className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                <div className="sm:col-span-1">
                  <span className="block text-[10px] text-gray-500 font-mono mb-1">COL A (A_TIME)</span>
                  <input
                    type="text"
                    disabled
                    value="[TIMESTAMP]"
                    className="w-full bg-white/5 border border-white/5 text-gray-500 rounded-lg p-2 text-xs font-mono text-center"
                  />
                </div>
                <div className="sm:col-span-1">
                  <span className="block text-[10px] text-gray-400 font-mono mb-1">COL B (ACTION)</span>
                  <input
                    type="text"
                    placeholder="e.g. USER_LOGIN"
                    value={col1}
                    onChange={e => setCol1(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-xs font-mono text-white placeholder-gray-600 focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>
                <div className="sm:col-span-1">
                  <span className="block text-[10px] text-gray-400 font-mono mb-1">COL C (USER)</span>
                  <input
                    type="text"
                    placeholder="e.g. system"
                    value={col2}
                    onChange={e => setCol2(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-xs font-mono text-white placeholder-gray-600 focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>
                <div className="sm:col-span-1">
                  <span className="block text-[10px] text-gray-400 font-mono mb-1">COL D (STATUS)</span>
                  <input
                    type="text"
                    placeholder="e.g. NOMINAL"
                    value={col3}
                    onChange={e => setCol3(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-xs font-mono text-white placeholder-gray-600 focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>
                <div className="sm:col-span-1 flex items-end">
                  <button
                    type="submit"
                    disabled={isAppending}
                    className="w-full bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-lg py-2 px-3 text-xs font-semibold font-mono tracking-wider uppercase flex items-center justify-center gap-1.5 transition-colors cursor-pointer h-[34px]"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {isAppending ? 'Pushing...' : 'Append'}
                  </button>
                </div>
              </form>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
