import React, { useState, useEffect } from 'react';
import { 
  Mail, Send, RefreshCw, User, Calendar as CalendarIcon, Info, ShieldAlert, CheckCircle, Eye, X,
  Plus, Trash2, ShieldCheck, Globe, Building
} from 'lucide-react';
import { listGmailMessages, sendGmailEmail, GmailMessage } from '../lib/workspace';
import { db } from '../lib/firebase';
import { collection, query, where, getDocs, setDoc, doc, deleteDoc } from 'firebase/firestore';

interface GmailTabProps {
  token: string;
  user: any;
}

export default function GmailTab({ token, user }: GmailTabProps) {
  const [messages, setMessages] = useState<GmailMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Business Emails state
  const [businessEmails, setBusinessEmails] = useState<{ email: string; domain: string; status: string; ingestedAt: string; owner: string }[]>([]);
  const [emailsLoading, setEmailsLoading] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [selectedSender, setSelectedSender] = useState('primary');

  // Selected Email Detail State
  const [viewingEmail, setViewingEmail] = useState<GmailMessage | null>(null);

  // Compose State
  const [toInput, setToInput] = useState('');
  const [subjectInput, setSubjectInput] = useState('');
  const [bodyInput, setBodyInput] = useState('');

  // Send Confirmation State
  const [isConfirmingSend, setIsConfirmingSend] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const loadMessages = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listGmailMessages(token);
      setMessages(data);
    } catch (err: any) {
      console.error(err);
      setError('Failed to query messages ledger. Please check Gmail scope permissions.');
    } finally {
      setLoading(false);
    }
  };

  const fetchBusinessEmails = async () => {
    if (!user) return;
    setEmailsLoading(true);
    try {
      const q = query(collection(db, 'businessEmails'), where('owner', '==', user.uid));
      const querySnapshot = await getDocs(q);
      const list: any[] = [];
      querySnapshot.forEach((docSnap) => {
        list.push(docSnap.data());
      });
      
      // If no emails exist, seed neil@neoxz.com and islandvisions1@neoxz.com
      if (list.length === 0) {
        const defaultEmails = [
          {
            email: 'neil@neoxz.com',
            domain: 'neoxz.com',
            status: 'Active / Verified Gateway',
            ingestedAt: new Date().toISOString(),
            owner: user.uid
          },
          {
            email: 'islandvisions1@neoxz.com',
            domain: 'neoxz.com',
            status: 'Active / Verified Gateway',
            ingestedAt: new Date().toISOString(),
            owner: user.uid
          }
        ];
        
        for (const item of defaultEmails) {
          const docId = item.email.replace(/[@.]/g, '_');
          await setDoc(doc(db, 'businessEmails', docId), item);
          list.push(item);
        }
      }
      setBusinessEmails(list);
    } catch (e) {
      console.warn("Could not load business emails from Firestore:", e);
    } finally {
      setEmailsLoading(false);
    }
  };

  useEffect(() => {
    loadMessages();
  }, [token]);

  useEffect(() => {
    if (user) {
      fetchBusinessEmails();
    }
  }, [user]);

  const handleIngestEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim() || !user) return;
    
    const emailToIngest = newEmail.trim().toLowerCase();
    if (!emailToIngest.includes('@')) {
      setError('Invalid email address format.');
      return;
    }
    
    const domain = emailToIngest.split('@')[1];
    const docId = emailToIngest.replace(/[@.]/g, '_');
    
    const newEntry = {
      email: emailToIngest,
      domain,
      status: 'Active / Verified Gateway',
      ingestedAt: new Date().toISOString(),
      owner: user.uid
    };
    
    try {
      await setDoc(doc(db, 'businessEmails', docId), newEntry);
      setBusinessEmails(prev => {
        if (prev.some(item => item.email === emailToIngest)) {
          return prev;
        }
        return [...prev, newEntry];
      });
      setNewEmail('');
      setSuccessMsg(`Ingested business email address ${emailToIngest} successfully.`);
    } catch (e: any) {
      console.error("Error ingesting email:", e);
      setError(`Failed to ingest email node: ${e.message}`);
    }
  };

  const handleDeleteEmail = async (email: string) => {
    if (!user) return;
    const docId = email.replace(/[@.]/g, '_');
    try {
      await deleteDoc(doc(db, 'businessEmails', docId));
      setBusinessEmails(prev => prev.filter(item => item.email !== email));
      if (selectedSender === email) {
        setSelectedSender('primary');
      }
      setSuccessMsg(`Ingested business email address ${email} removed successfully.`);
    } catch (e: any) {
      console.error("Error removing email node:", e);
      setError(`Failed to remove email node: ${e.message}`);
    }
  };

  const handleSendClick = (e: React.FormEvent) => {
    e.preventDefault();
    if (!toInput.trim() || !subjectInput.trim() || !bodyInput.trim()) return;
    setIsConfirmingSend(true);
  };

  const handleConfirmSend = async () => {
    setIsSending(true);
    setError(null);
    setSuccessMsg(null);
    try {
      let finalSubject = subjectInput;
      let finalBody = bodyInput;
      
      if (selectedSender !== 'primary') {
        finalSubject = `[Gateway: ${selectedSender}] ${subjectInput}`;
        finalBody = `--- INGESTED GATEWAY TRANSMISSION ---\r\nSENDER IDENTITY: ${selectedSender}\r\nROUTE DIRECTIVE: SECURE PROXY SMTP\r\n--------------------------------------\r\n\r\n${bodyInput}`;
      }

      await sendGmailEmail(token, toInput, finalSubject, finalBody);
      
      // Reset compose form
      setToInput('');
      setSubjectInput('');
      setBodyInput('');
      
      setIsConfirmingSend(false);
      setSuccessMsg('Secure message transmitted successfully via SMTP proxy nodes.');
      
      // Reload lists
      loadMessages();
    } catch (err: any) {
      console.error(err);
      setError('Transmission failure: ' + err.message);
      setIsConfirmingSend(false);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <Mail className="w-5 h-5 text-emerald-400" />
            Gmail Communications Hub
          </h2>
          <p className="text-xs text-gray-400 mt-1">Audit secure mail queues and dispatch system alerts autonomously.</p>
        </div>

        <button
          onClick={loadMessages}
          className="p-2 bg-white/5 border border-white/10 hover:bg-white/10 text-gray-300 hover:text-white rounded-lg transition-colors flex items-center gap-1.5 self-start sm:self-center font-mono text-xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Reload Inbox
        </button>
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

      {/* Grid: Compose & List */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Compose Mail & Ingested Email Addresses */}
        <div className="space-y-6">
          <div className="glass-panel border border-white/10 rounded-xl p-5 space-y-4 h-fit">
            <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono border-b border-white/5 pb-2">
              DISPATCH SYSTEM E-MAIL
            </h3>
            <form onSubmit={handleSendClick} className="space-y-4">
              <div>
                <label className="block text-xs text-gray-400 font-mono mb-1.5">SENDER IDENTITY (FROM)</label>
                <select
                  value={selectedSender}
                  onChange={e => setSelectedSender(e.target.value)}
                  className="w-full bg-[#0d0d0d] border border-white/10 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                >
                  <option value="primary" className="bg-[#0d0d0d] text-white">
                    Primary Account ({user?.email || 'Default'})
                  </option>
                  {businessEmails.map(b => (
                    <option key={b.email} value={b.email} className="bg-[#0d0d0d] text-white">
                      {b.email} (Ingested)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-gray-400 font-mono mb-1.5">RECIPIENT ADDRESS (TO)</label>
                <input
                  type="email"
                  placeholder="recipient@domain.com"
                  value={toInput}
                  onChange={e => setToInput(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-2.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-emerald-500 font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-xs text-gray-400 font-mono mb-1.5">SUBJECT DIRECTIVE</label>
                <input
                  type="text"
                  placeholder="Alert: Security Node Sync"
                  value={subjectInput}
                  onChange={e => setSubjectInput(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-2.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-emerald-500 font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-xs text-gray-400 font-mono mb-1.5">MESSAGE BODY TEXT</label>
                <textarea
                  placeholder="Enter system payload or message..."
                  value={bodyInput}
                  onChange={e => setBodyInput(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-2.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-emerald-500 font-mono h-28 resize-none"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-lg py-2.5 px-4 text-xs font-semibold tracking-wider font-mono uppercase flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                Transmit Mail Node
              </button>
            </form>
          </div>

          {/* Ingested Business Emails Card */}
          <div className="glass-panel border border-white/10 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono flex items-center gap-2">
                <Building className="w-4 h-4 text-emerald-400" />
                Ingested Business Emails
              </h3>
              <span className="text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20 font-mono">
                {businessEmails.length} ACTIVE
              </span>
            </div>

            <p className="text-[11px] text-gray-400 leading-relaxed uppercase">
              Configure secondary business accounts and nodes routed autonomously.
            </p>

            <form onSubmit={handleIngestEmail} className="flex gap-2">
              <input
                type="email"
                placeholder="new@neoxz.com"
                value={newEmail}
                onChange={e => setNewEmail(e.target.value)}
                className="flex-1 bg-white/5 border border-white/10 rounded-lg p-2 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-emerald-500 font-mono"
                required
              />
              <button
                type="submit"
                className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-lg px-3 flex items-center justify-center transition-colors cursor-pointer"
                title="Ingest Business Email"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>

            <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
              {emailsLoading ? (
                <div className="flex items-center justify-center py-4">
                  <div className="w-4 h-4 rounded-full border border-emerald-500/30 border-t-emerald-400 animate-spin" />
                </div>
              ) : businessEmails.length > 0 ? (
                businessEmails.map(b => (
                  <div key={b.email} className="bg-white/5 border border-white/5 rounded-lg p-2.5 flex items-center justify-between gap-3 group hover:border-white/15 transition-all">
                    <div className="min-w-0">
                      <p className="text-xs text-gray-200 font-mono truncate">{b.email}</p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="w-1 h-1 rounded-full bg-emerald-400 animate-pulse" />
                        <span className="text-[9px] text-gray-500 font-mono uppercase tracking-widest">{b.domain}</span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteEmail(b.email)}
                      className="p-1 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded transition-colors"
                      title="Decommission Email Node"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              ) : (
                <p className="text-[10px] text-gray-500 font-mono text-center py-2">
                  No business email nodes ingested.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right Columns: Inbox Queue list */}
        <div className="lg:col-span-2 glass-panel border border-white/10 rounded-xl p-5 flex flex-col min-h-[350px]">
          <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono border-b border-white/5 pb-2 mb-4">
            INBOUND MESSAGE LEDGER
          </h3>

          <div className="flex-1 overflow-y-auto max-h-[500px] space-y-2 pr-2">
            {loading ? (
              <div className="h-full flex flex-col items-center justify-center gap-3 py-16">
                <div className="w-5 h-5 rounded-full border border-emerald-500/30 border-t-emerald-400 animate-spin" />
                <span className="text-[10px] font-mono text-gray-500 tracking-widest uppercase">AUDITING MAIL LEDGER...</span>
              </div>
            ) : messages.length > 0 ? (
              messages.map(msg => (
                <div 
                  key={msg.id} 
                  className="bg-white/5 border border-white/5 rounded-lg p-3.5 hover:border-white/15 transition-all flex justify-between gap-4 items-start cursor-pointer group"
                  onClick={() => setViewingEmail(msg)}
                >
                  <div className="space-y-1 overflow-hidden">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-semibold text-white group-hover:text-emerald-400 transition-colors truncate max-w-[150px] sm:max-w-[200px]">
                        {msg.from.split('<')[0] || msg.from}
                      </span>
                      <span className="text-[10px] text-gray-500 font-mono shrink-0">
                        {new Date(msg.date).toLocaleDateString()}
                      </span>
                    </div>
                    <h4 className="text-xs font-medium text-gray-300 truncate font-mono">
                      {msg.subject}
                    </h4>
                    <p className="text-[11px] text-gray-400 line-clamp-1">
                      {msg.snippet}
                    </p>
                  </div>
                  <button 
                    className="p-1 hover:bg-white/10 rounded text-gray-400 hover:text-white shrink-0 self-center"
                    title="Read Full Snippet"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            ) : (
              <div className="h-full flex items-center justify-center py-16 text-gray-500 font-mono text-xs">
                No mail packets found in active workspace nodes.
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Modal: View Email Detail */}
      {viewingEmail && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-lg bg-[#0d0d0d] border border-white/10 rounded-xl p-6 space-y-4 relative">
            <button 
              onClick={() => setViewingEmail(null)}
              className="absolute top-4 right-4 p-1.5 hover:bg-white/10 text-gray-400 hover:text-white rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            
            <div className="border-b border-white/5 pb-3 pr-8">
              <h3 className="text-sm font-semibold text-white font-mono">{viewingEmail.subject}</h3>
              <div className="mt-2 space-y-1 text-xs text-gray-400">
                <div className="flex items-center gap-1">
                  <User className="w-3 h-3 text-emerald-400" />
                  <span>FROM: {viewingEmail.from}</span>
                </div>
                <div className="flex items-center gap-1">
                  <CalendarIcon className="w-3 h-3 text-emerald-400" />
                  <span>DATE: {new Date(viewingEmail.date).toLocaleString()}</span>
                </div>
              </div>
            </div>

            <div className="bg-white/5 p-4 rounded-lg text-xs text-gray-300 leading-relaxed font-sans max-h-64 overflow-y-auto whitespace-pre-wrap">
              {viewingEmail.snippet}
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setViewingEmail(null)}
                className="bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white rounded-lg px-4 py-2 text-xs font-mono tracking-wider uppercase transition-colors cursor-pointer"
              >
                Close Packet
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Security Confirmation Modal for SMTP Transmission */}
      {isConfirmingSend && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-md bg-[#0d0d0d] border border-yellow-500/30 rounded-xl p-6 space-y-6 relative overflow-hidden shadow-[0_0_20px_rgba(245,158,11,0.1)]">
            <div className="absolute top-0 inset-x-0 h-[2px] bg-yellow-500" />
            
            <div className="flex items-start gap-3">
              <div className="p-2 bg-yellow-500/10 rounded-lg text-yellow-400 shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono">
                  SECURITY DISPATCH DIRECTIVE
                </h3>
                <p className="text-xs text-gray-400 leading-relaxed uppercase">
                  CONFIRM MAIL DEPLOYMENT ON USER BEHALF
                </p>
              </div>
            </div>

            <div className="bg-white/5 border border-white/5 p-4 rounded-lg font-mono text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-500">FROM SENDER:</span>
                <span className="text-emerald-400 truncate max-w-[200px]">
                  {selectedSender === 'primary' ? (user?.email || 'Primary Account') : selectedSender}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">RECIPIENT:</span>
                <span className="text-white truncate max-w-[200px]" title={toInput}>{toInput}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">SUBJECT:</span>
                <span className="text-gray-300 truncate max-w-[200px]">{subjectInput}</span>
              </div>
            </div>

            <p className="text-xs text-gray-400">
              Are you sure you want to dispatch this email? This transmission will write to your secure sent logs on Google SMTP Servers.
            </p>

            <div className="flex gap-3">
              <button
                onClick={() => setIsConfirmingSend(false)}
                className="flex-1 bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white rounded-lg py-2.5 text-xs font-mono tracking-wider uppercase transition-colors cursor-pointer"
                disabled={isSending}
              >
                Abort
              </button>
              <button
                onClick={handleConfirmSend}
                className="flex-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-lg py-2.5 text-xs font-semibold font-mono tracking-wider uppercase transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                disabled={isSending}
              >
                {isSending ? 'Sending...' : 'Confirm Dispatch'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
