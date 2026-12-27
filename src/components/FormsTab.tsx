import React, { useState, useEffect } from 'react';
import { 
  FileText, Plus, RefreshCw, CheckCircle, ExternalLink, Users, ClipboardList, HelpCircle, Eye
} from 'lucide-react';
import { 
  listGoogleForms, getGoogleForm, getGoogleFormResponses, createGoogleForm, isWorkspaceAuthError, GoogleForm, GoogleFormResponse, WorkspaceFile 
} from '../lib/workspace';
import { isValidGoogleAccessToken } from '../lib/firebase';
import WorkspaceAuthBanner from './WorkspaceAuthBanner';
import { useNotifications } from '../context/NotificationContext';
import { extractErrorMessage } from '../lib/errorHandler';
import { validateNonEmptyText } from '../lib/validation';

interface FormsTabProps {
  token: string;
}

export default function FormsTab({ token }: FormsTabProps) {
  const { notifyError, notifySuccess } = useNotifications();
  const [forms, setForms] = useState<WorkspaceFile[]>([]);
  const [selectedFormId, setSelectedFormId] = useState<string>('');
  const [loadingList, setLoadingList] = useState(false);

  // Form Detail & Responses State
  const [activeForm, setActiveForm] = useState<GoogleForm | null>(null);
  const [responses, setResponses] = useState<GoogleFormResponse[]>([]);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // New Form Creation State
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const hasGoogleAuth = isValidGoogleAccessToken(token);

  const loadFormsList = async () => {
    if (!isValidGoogleAccessToken(token)) {
      setForms([]);
      setSelectedFormId('');
      setActiveForm(null);
      setResponses([]);
      setError(null);
      setLoadingList(false);
      return;
    }
    setLoadingList(true);
    setError(null);
    try {
      const data = await listGoogleForms(token);
      setForms(data);
      if (data.length > 0 && !selectedFormId) {
        setSelectedFormId(data[0].id);
      }
    } catch (err: any) {
      if (isWorkspaceAuthError(err)) {
        console.warn('Forms authorization required:', err.message);
        setForms([]);
        setError(null);
      } else {
        console.error(err);
        setError('Failed to fetch Google Forms. Please ensure permissions are granted.');
      }
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    loadFormsList();
  }, [token]);

  const loadFormDetailsAndResponses = async () => {
    if (!selectedFormId || !isValidGoogleAccessToken(token)) return;
    setLoadingDetails(true);
    setError(null);
    try {
      const [formData, responseData] = await Promise.all([
        getGoogleForm(token, selectedFormId),
        getGoogleFormResponses(token, selectedFormId)
      ]);
      setActiveForm(formData);
      setResponses(responseData);
    } catch (err: any) {
      if (isWorkspaceAuthError(err)) {
        console.warn('Forms read authorization required:', err.message);
        setActiveForm(null);
        setResponses([]);
        setError(null);
      } else {
        console.error(err);
        setError('Could not download complete form details or responses.');
      }
    } finally {
      setLoadingDetails(false);
    }
  };

  useEffect(() => {
    if (selectedFormId) {
      loadFormDetailsAndResponses();
    } else {
      setActiveForm(null);
      setResponses([]);
    }
  }, [selectedFormId]);

  const handleCreateForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const titleCheck = validateNonEmptyText(newTitle, {
      fieldName: 'Form title',
      minLen: 2,
      maxLen: 160,
    });
    if (!titleCheck.valid) {
      setError(titleCheck.error!);
      notifyError('Validation Error', titleCheck.error!, 'forms');
      return;
    }
    if (!isValidGoogleAccessToken(token)) {
      const authErr = 'Sign in with Google OAuth to deploy a live Google Form.';
      setError(authErr);
      notifyError('Google OAuth Required', authErr, 'forms');
      return;
    }
    setIsCreating(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const created = await createGoogleForm(token, titleCheck.value!, newDesc.trim() || 'Feedback and Survey Node');
      setNewTitle('');
      setNewDesc('');
      const msg = `Google Form "${created.info?.title}" deployed with default feedback ratings question!`;
      setSuccessMsg(msg);
      notifySuccess('Google Form Deployed', msg, 'forms');
      
      // Reload lists
      const data = await listGoogleForms(token);
      setForms(data);
      setSelectedFormId(created.formId);
    } catch (err: unknown) {
      const msg = `Form deployment failed: ${extractErrorMessage(err)}`;
      console.error(err);
      setError(msg);
      notifyError('Form Deployment Failed', msg, 'forms');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Tab Title */}
      <div>
        <h2 className="text-xl font-semibold text-white flex items-center gap-2">
          <ClipboardList className="w-5 h-5 text-emerald-400" />
          Google Forms Portal
        </h2>
        <p className="text-xs text-gray-400 mt-1">Deploy automated feedback channels, retrieve user submissions, and view question structures.</p>
      </div>

      {!hasGoogleAuth && (
        <WorkspaceAuthBanner
          serviceName="Google Forms"
          description="Sign in with Google to deploy surveys, inspect form structures, and view collected responses."
        />
      )}

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-xs text-red-400 font-mono">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 text-xs text-emerald-400 flex items-center gap-2">
          <CheckCircle className="w-4 h-4" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column - Creator & List */}
        <div className="space-y-6">
          {/* Form Creator */}
          <div className="glass-panel border border-white/10 rounded-xl p-6 space-y-4">
            <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono border-b border-white/5 pb-2 flex items-center gap-2">
              <Plus className="w-4 h-4 text-emerald-400" />
              DEPLOY SURVEY FORM
            </h3>
            <form onSubmit={handleCreateForm} className="space-y-3">
              <div>
                <label className="block text-[10px] font-mono text-gray-400 uppercase mb-1">Form Title</label>
                <input 
                  type="text" 
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. NEOXZ Customer Satisfaction"
                  className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-xs text-white placeholder-gray-500 focus:border-emerald-400/50 outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono text-gray-400 uppercase mb-1">Description (Optional)</label>
                <textarea 
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Form objective or guidelines..."
                  rows={2}
                  className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-xs text-white placeholder-gray-500 focus:border-emerald-400/50 outline-none resize-none"
                />
              </div>
              <button
                type="submit"
                disabled={isCreating}
                className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white font-medium py-2 rounded text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {isCreating ? 'Deploying...' : 'Deploy Form'}
              </button>
            </form>
          </div>

          {/* Form Directory */}
          <div className="glass-panel border border-white/10 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono">
                FORM NODES
              </h3>
              <button 
                onClick={loadFormsList}
                disabled={loadingList}
                className="p-1 hover:bg-white/5 rounded text-gray-400 hover:text-white transition-colors"
                title="Reload List"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {forms.map((form) => (
                <button
                  key={form.id}
                  onClick={() => setSelectedFormId(form.id)}
                  className={`w-full text-left p-3 rounded-lg border transition-all flex items-start gap-3 ${
                    selectedFormId === form.id 
                      ? 'bg-emerald-500/10 border-emerald-500/30' 
                      : 'bg-white/5 border-white/5 hover:bg-white/10'
                  }`}
                >
                  <ClipboardList className={`w-4 h-4 shrink-0 mt-0.5 ${selectedFormId === form.id ? 'text-emerald-400' : 'text-gray-400'}`} />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-gray-200 truncate">{form.name}</p>
                    <p className="text-[10px] text-gray-500 font-mono mt-0.5">ID: {form.id.slice(0, 8)}...</p>
                  </div>
                </button>
              ))}

              {forms.length === 0 && !loadingList && (
                <div className="text-center py-8 text-xs text-gray-500 font-mono">
                  NO ACTIVE FORMS DEPLOYED.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right column (Detailed review) */}
        <div className="lg:col-span-2 space-y-6">
          {loadingDetails ? (
            <div className="glass-panel border border-white/10 rounded-xl p-12 flex flex-col items-center justify-center gap-3">
              <div className="w-8 h-8 rounded-full border-2 border-emerald-500/30 border-t-emerald-400 animate-spin" />
              <span className="text-xs font-mono text-gray-500 tracking-widest uppercase">DOWNLOADING FORM BUFFER...</span>
            </div>
          ) : activeForm ? (
            <div className="space-y-6">
              {/* Form Metadata Header */}
              <div className="glass-panel border border-white/10 rounded-xl p-6 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="text-[9px] font-mono text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/10 uppercase font-bold tracking-wider">
                      ACTIVE SURVEY NODE
                    </span>
                    <h3 className="text-lg font-semibold text-white mt-2">{activeForm.info?.title}</h3>
                    <p className="text-xs text-gray-400 mt-1 leading-relaxed">{activeForm.info?.description || 'No description provided.'}</p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    {activeForm.responderUri && (
                      <a 
                        href={activeForm.responderUri} 
                        target="_blank" 
                        rel="noreferrer"
                        className="bg-emerald-500 hover:bg-emerald-600 text-white px-3 py-1.5 rounded text-xs font-medium flex items-center gap-1.5 transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Fill Form
                      </a>
                    )}
                    <a 
                      href={`https://docs.google.com/forms/d/${activeForm.formId}/edit`} 
                      target="_blank" 
                      rel="noreferrer"
                      className="bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded text-xs font-medium flex items-center gap-1.5 transition-colors"
                    >
                      Edit Form
                    </a>
                  </div>
                </div>

                {/* Form overview metrics */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2 border-t border-white/5">
                  <div className="bg-white/5 p-3 rounded-lg border border-white/5">
                    <p className="text-[10px] font-mono text-gray-500 uppercase">Questions Count</p>
                    <p className="text-base font-semibold text-white font-mono mt-1">{activeForm.items?.length || 0}</p>
                  </div>
                  <div className="bg-white/5 p-3 rounded-lg border border-white/5">
                    <p className="text-[10px] font-mono text-gray-500 uppercase">Total Responses</p>
                    <p className="text-base font-semibold text-white font-mono mt-1">{responses.length}</p>
                  </div>
                  <div className="bg-white/5 p-3 rounded-lg border border-white/5 col-span-2 sm:col-span-1">
                    <p className="text-[10px] font-mono text-gray-500 uppercase">Status</p>
                    <span className="inline-flex items-center gap-1 text-xs font-mono text-emerald-400 font-semibold mt-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      LIVE
                    </span>
                  </div>
                </div>
              </div>

              {/* Form questions review */}
              <div className="glass-panel border border-white/10 rounded-xl p-6 space-y-4">
                <h4 className="text-xs font-semibold text-white tracking-wider uppercase font-mono border-b border-white/5 pb-2 flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-emerald-400" />
                  QUESTION OUTLINE ({activeForm.items?.length || 0})
                </h4>
                <div className="space-y-3">
                  {activeForm.items?.map((item, index) => (
                    <div key={item.itemId} className="bg-white/5 p-3 rounded-lg border border-white/5 space-y-2">
                      <div className="flex items-start gap-2 justify-between">
                        <span className="text-[10px] font-mono text-emerald-400">Q{index + 1}</span>
                        {item.questionItem?.question.required && (
                          <span className="text-[9px] text-red-400 bg-red-400/10 border border-red-400/10 px-1 py-0.2 rounded font-mono">REQUIRED</span>
                        )}
                      </div>
                      <h5 className="text-xs font-medium text-white">{item.title}</h5>
                      {item.description && (
                        <p className="text-[10px] text-gray-500 leading-relaxed">{item.description}</p>
                      )}
                      {item.questionItem?.question.choiceQuestion && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {item.questionItem.question.choiceQuestion.options.map((opt, oIdx) => (
                            <span key={oIdx} className="text-[9px] bg-white/10 text-gray-300 font-mono px-2 py-0.5 rounded border border-white/5">
                              ○ {opt.value}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                  {(!activeForm.items || activeForm.items.length === 0) && (
                    <p className="text-xs text-gray-500 font-mono py-4 text-center">No question items found in the form structure.</p>
                  )}
                </div>
              </div>

              {/* Form responses review */}
              <div className="glass-panel border border-white/10 rounded-xl p-6 space-y-4">
                <h4 className="text-xs font-semibold text-white tracking-wider uppercase font-mono border-b border-white/5 pb-2 flex items-center gap-2">
                  <Users className="w-4 h-4 text-emerald-400" />
                  SUBMITTED RESPONSIONS ({responses.length})
                </h4>
                <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
                  {responses.map((resp) => (
                    <div key={resp.responseId} className="bg-white/5 p-4 rounded-lg border border-white/5 space-y-3">
                      <div className="flex items-center justify-between border-b border-white/5 pb-2">
                        <span className="text-[10px] font-mono text-gray-400">ID: {resp.responseId.slice(0, 10)}...</span>
                        <span className="text-[9px] font-mono text-gray-500">{new Date(resp.lastSubmittedTime).toLocaleString()}</span>
                      </div>
                      
                      {/* Answers Map */}
                      <div className="space-y-2">
                        {activeForm.items?.map((item) => {
                          const qId = item.questionItem?.question.questionId;
                          const ansObj = qId && resp.answers ? resp.answers[qId] : null;
                          const answersList = ansObj?.textAnswers?.answers?.map(a => a.value) || [];
                          
                          return (
                            <div key={item.itemId} className="grid grid-cols-3 gap-2 text-xs">
                              <span className="text-gray-400 font-medium col-span-1 truncate" title={item.title}>
                                {item.title || 'Question'}
                              </span>
                              <span className="text-emerald-300 font-mono col-span-2">
                                {answersList.length > 0 ? answersList.join(', ') : '—'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}

                  {responses.length === 0 && (
                    <div className="text-center py-12">
                      <Eye className="w-8 h-8 text-gray-600 mx-auto mb-2" />
                      <p className="text-xs text-gray-500 font-mono">No feedback submissions found yet.</p>
                      <p className="text-[10px] text-gray-600 mt-1">Copy the link below and share it with reviewers to capture responses.</p>
                      {activeForm.responderUri && (
                        <input 
                          type="text" 
                          readOnly 
                          value={activeForm.responderUri} 
                          onClick={(e) => (e.target as HTMLInputElement).select()}
                          className="mt-3 w-full bg-black/40 border border-white/5 rounded px-2 py-1 text-[10px] text-gray-400 font-mono text-center outline-none"
                        />
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-panel border border-white/10 rounded-xl p-12 text-center text-gray-500 space-y-3">
              <ClipboardList className="w-12 h-12 text-gray-600 mx-auto" />
              <p className="text-sm font-mono uppercase tracking-wider">No Active Form Selected</p>
              <p className="text-xs text-gray-500">Deploy a new feedback channel or choose an existing form node to review details.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
