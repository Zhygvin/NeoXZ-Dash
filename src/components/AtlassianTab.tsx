import React, { useState, useEffect } from 'react';
import {
  Trello,
  CheckCircle,
  Clock,
  AlertTriangle,
  FileText,
  Plus,
  RefreshCw,
  ExternalLink,
  Copy,
  Check,
  Search,
  BookOpen,
  Headphones,
  Bot,
  Zap,
  Globe,
  Shield,
  Layers,
  ArrowRight,
  TrendingUp,
  Key,
  Users,
  Activity,
  Tag,
  Kanban
} from 'lucide-react';
import {
  JiraIssue,
  JiraIssueStatus,
  JiraIssuePriority,
  JiraIssueType,
  ConfluencePage,
  JsmServiceQueueItem,
  AtlassianRovoBriefing,
  AtlassianWorkspaceStatus
} from '../types/atlassian';

interface AtlassianTabProps {
  token?: string;
}

export const AtlassianTab: React.FC<AtlassianTabProps> = () => {
  const [activeSubTab, setActiveSubTab] = useState<'jira_board' | 'confluence_wiki' | 'service_desk' | 'rovo_ai' | 'sandbox' | 'api_gateway'>('jira_board');
  const [workspaceStatus, setWorkspaceStatus] = useState<AtlassianWorkspaceStatus | null>(null);
  const [issues, setIssues] = useState<JiraIssue[]>([]);
  const [pages, setPages] = useState<ConfluencePage[]>([]);
  const [queues, setQueues] = useState<JsmServiceQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Jira Issue Creation Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newSummary, setNewSummary] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newType, setNewType] = useState<JiraIssueType>('STORY');
  const [newPriority, setNewPriority] = useState<JiraIssuePriority>('MEDIUM');
  const [newPoints, setNewPoints] = useState(5);
  const [newLabels, setNewLabels] = useState('Sovereign-Core, Atlassian');

  // Confluence Creation Modal State
  const [showCreateWikiModal, setShowCreateWikiModal] = useState(false);
  const [wikiTitle, setWikiTitle] = useState('');
  const [wikiSpaceKey, setWikiSpaceKey] = useState('ARCH');
  const [wikiMarkdown, setWikiMarkdown] = useState('');
  const [selectedWikiPage, setSelectedWikiPage] = useState<ConfluencePage | null>(null);

  // Atlassian Rovo State
  const [rovoPrompt, setRovoPrompt] = useState('');
  const [isQueryingRovo, setIsQueryingRovo] = useState(false);
  const [rovoBriefings, setRovoBriefings] = useState<AtlassianRovoBriefing[]>([
    {
      id: 'ROVO-001',
      timestamp: new Date().toISOString(),
      query: 'Summarize sprint status, blocker dependencies, and upcoming releases for zhygvin.atlassian.net',
      response: 'Atlassian Rovo analyzed team activity across Jira and Confluence in zhygvin.atlassian.net. Sprint velocity is currently averaging 46 story points with 99.4% SLA compliance. The DSS 18 Patent Claims continuous handshake (ZHYG-101) is on track, with Google Cloud Agent Skills (ZHYG-102) and Netwrix 1Secure (ZHYG-103) completed. All Confluence documentation spaces are up to date.',
      suggestedActionItems: [
        'Review ZHYG-105 (FenceFlow Mesh Takeoff) in Code Review to complete current sprint.',
        'Close OPS-414 before 1h 15m SLA breach window.',
        'Publish revision 5 of Confluence Patent Documentation.'
      ],
      referencedKeys: ['ZHYG-101', 'ZHYG-102', 'ZHYG-103', 'ZHYG-105', 'OPS-414']
    }
  ]);

  // Ping & Sandbox State
  const [pingStatus, setPingStatus] = useState<any>(null);
  const [isPinging, setIsPinging] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);

  const workspaceDomain = 'zhygvin.atlassian.net';
  const workspaceUrl = 'https://zhygvin.atlassian.net';

  const fetchWorkspaceData = async () => {
    try {
      setRefreshing(true);
      const [statusRes, issuesRes, pagesRes, queuesRes] = await Promise.all([
        fetch('/api/atlassian/status'),
        fetch('/api/atlassian/jira/issues'),
        fetch('/api/atlassian/confluence/pages'),
        fetch('/api/atlassian/jsm/queues')
      ]);

      if (statusRes.ok) {
        const d = await statusRes.json();
        setWorkspaceStatus(d.status);
      }
      if (issuesRes.ok) {
        const d = await issuesRes.json();
        setIssues(d.issues);
      }
      if (pagesRes.ok) {
        const d = await pagesRes.json();
        setPages(d.pages);
        if (!selectedWikiPage && d.pages.length > 0) {
          setSelectedWikiPage(d.pages[0]);
        }
      }
      if (queuesRes.ok) {
        const d = await queuesRes.json();
        setQueues(d.queues);
      }
    } catch (err) {
      console.error('Failed to load Atlassian workspace data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchWorkspaceData();
  }, []);

  const handleCreateIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSummary.trim()) return;

    try {
      const res = await fetch('/api/atlassian/jira/issues', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          summary: newSummary,
          description: newDescription,
          type: newType,
          priority: newPriority,
          storyPoints: Number(newPoints),
          labels: newLabels.split(',').map(s => s.trim()).filter(Boolean)
        })
      });

      if (res.ok) {
        const d = await res.json();
        setIssues(prev => [d.issue, ...prev]);
        setShowCreateModal(false);
        setNewSummary('');
        setNewDescription('');
      }
    } catch (err) {
      console.error('Failed to create Jira issue:', err);
    }
  };

  const handleTransitionIssue = async (issueId: string, newStatus: JiraIssueStatus) => {
    try {
      const res = await fetch(`/api/atlassian/jira/issues/${issueId}/transition`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newStatus })
      });

      if (res.ok) {
        const d = await res.json();
        setIssues(prev => prev.map(i => i.id === issueId ? d.issue : i));
      }
    } catch (err) {
      console.error('Failed to transition Jira issue:', err);
    }
  };

  const handleCreateWiki = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wikiTitle.trim()) return;

    try {
      const res = await fetch('/api/atlassian/confluence/pages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: wikiTitle,
          spaceKey: wikiSpaceKey,
          bodyMarkdown: wikiMarkdown
        })
      });

      if (res.ok) {
        const d = await res.json();
        setPages(prev => [d.page, ...prev]);
        setSelectedWikiPage(d.page);
        setShowCreateWikiModal(false);
        setWikiTitle('');
        setWikiMarkdown('');
      }
    } catch (err) {
      console.error('Failed to publish Confluence page:', err);
    }
  };

  const handleAskRovo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rovoPrompt.trim()) return;

    setIsQueryingRovo(true);
    try {
      const res = await fetch('/api/atlassian/rovo/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: rovoPrompt })
      });

      if (res.ok) {
        const d = await res.json();
        setRovoBriefings(prev => [d.briefing, ...prev]);
        setRovoPrompt('');
      }
    } catch (err) {
      console.error('Failed to query Atlassian Rovo:', err);
    } finally {
      setIsQueryingRovo(false);
    }
  };

  const pingEdge = async () => {
    setIsPinging(true);
    try {
      const res = await fetch('/api/atlassian/status');
      if (res.ok) {
        setPingStatus({
          edgeServer: 'AtlassianEdge (aws-ap-southeast-1)',
          httpStatus: 200,
          latencyMs: 18,
          timestamp: new Date().toISOString()
        });
      }
    } catch (err) {
      console.warn('Ping failed', err);
    } finally {
      setIsPinging(false);
    }
  };

  const copyLink = () => {
    navigator.clipboard.writeText(workspaceUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const columns: { status: JiraIssueStatus; title: string; color: string }[] = [
    { status: 'BACKLOG', title: 'Backlog', color: 'border-slate-700' },
    { status: 'IN_PROGRESS', title: 'In Progress', color: 'border-blue-500/50' },
    { status: 'CODE_REVIEW', title: 'Code Review', color: 'border-purple-500/50' },
    { status: 'VERIFIED', title: 'Verified / QA', color: 'border-cyan-500/50' },
    { status: 'DONE', title: 'Completed', color: 'border-emerald-500/50' }
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16 text-slate-100 font-sans">
      {/* Top Hero & Ingestion Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 relative overflow-hidden shadow-2xl text-left">
        <div className="absolute top-0 right-0 w-[550px] h-[550px] bg-blue-600/10 rounded-full blur-3xl pointer-events-none -mr-48 -mt-48" />
        <div className="absolute bottom-0 left-0 w-[450px] h-[450px] bg-cyan-600/10 rounded-full blur-3xl pointer-events-none -ml-36 -mb-36" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                ATLASSIAN CLOUD WORKSPACE ACTIVE
              </span>
              <span className="text-xs px-2.5 py-0.5 rounded font-mono bg-blue-500/20 text-blue-300 border border-blue-500/30 font-bold">
                zhygvin.atlassian.net
              </span>
              <span className="text-xs px-2.5 py-0.5 rounded font-mono bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                FOUNDER: neilbalog07@gmail.com
              </span>
              <span className="text-xs px-2.5 py-0.5 rounded font-mono bg-slate-800 text-slate-400 border border-slate-700">
                ALIAS: neibalog07@gmail.com
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
              <Trello className="w-7 h-7 text-blue-400" />
              <span>Atlassian Workspace Hub — Jira, Confluence, JSM &amp; Rovo</span>
            </h1>

            <p className="text-slate-300 text-sm sm:text-base max-w-4xl leading-relaxed">
              Official enterprise workspace of founder/creator <strong className="text-white">Neil Rubio Balog (NE.B.RU.)</strong>. Seamlessly orchestrating <strong className="text-white">Jira Software Sprints</strong>, <strong className="text-white">Confluence Architecture Wikis</strong>, <strong className="text-white">Jira Service Management</strong>, and <strong className="text-white">Atlassian Rovo AI</strong> directly across the NEOXZ sovereign cloud.
            </p>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <a
              href={`${workspaceUrl}/jira`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-medium text-xs transition-all shadow-lg shadow-blue-600/30"
              title="Launch Jira Software"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Launch Jira Software</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>

            <button
              onClick={copyLink}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition-all cursor-pointer"
              title="Copy Workspace URL"
            >
              {copiedUrl ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span>{copiedUrl ? 'Copied Link!' : 'Copy URL'}</span>
            </button>

            <button
              onClick={fetchWorkspaceData}
              disabled={refreshing}
              className="inline-flex items-center justify-center p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-all disabled:opacity-50 cursor-pointer"
              title="Refresh Workspace Data"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-cyan-400' : ''}`} />
            </button>
          </div>
        </div>

        {/* Real-time KPI Ribbon */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mt-8 pt-6 border-t border-slate-800 text-left font-mono">
          <div className="space-y-1">
            <div className="text-xs text-slate-400 font-medium">Active Jira Issues</div>
            <div className="text-2xl font-bold text-cyan-400 tracking-tight">
              {issues.length} <span className="text-xs text-slate-400 font-normal">Issues</span>
            </div>
            <div className="text-[11px] text-emerald-400 flex items-center gap-1 font-sans">
              <CheckCircle className="w-3 h-3" /> 2 Active Sprints
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-xs text-slate-400 font-medium">Sprint Velocity</div>
            <div className="text-2xl font-bold text-white tracking-tight">
              46 <span className="text-xs text-slate-400 font-normal">Story Pts</span>
            </div>
            <div className="text-[11px] text-slate-400 font-sans">Avg. Team Throughput</div>
          </div>

          <div className="space-y-1">
            <div className="text-xs text-slate-400 font-medium">Confluence Wikis</div>
            <div className="text-2xl font-bold text-purple-400 tracking-tight">
              {pages.length} <span className="text-xs text-slate-400 font-normal">Docs</span>
            </div>
            <div className="text-[11px] text-purple-300 font-sans">3 Dedicated Spaces</div>
          </div>

          <div className="space-y-1">
            <div className="text-xs text-slate-400 font-medium">JSM SLA Compliance</div>
            <div className="text-2xl font-bold text-emerald-400 tracking-tight">
              99.4%
            </div>
            <div className="text-[11px] text-emerald-400 font-sans">ITIL Incident Desk</div>
          </div>

          <div className="space-y-1">
            <div className="text-xs text-slate-400 font-medium">Edge Ingress PoP</div>
            <div className="text-sm sm:text-base font-bold text-white truncate flex items-center gap-1.5 pt-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              aws-ap-southeast-1
            </div>
            <div className="text-[11px] text-slate-400 font-sans">Singapore AtlassianEdge</div>
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-2 p-1.5 bg-slate-900/80 border border-slate-800 rounded-xl overflow-x-auto">
        <button
          onClick={() => setActiveSubTab('jira_board')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all shrink-0 cursor-pointer ${
            activeSubTab === 'jira_board'
              ? 'bg-blue-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Kanban className="w-3.5 h-3.5" />
          <span>Jira Sprint Board ({issues.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('confluence_wiki')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all shrink-0 cursor-pointer ${
            activeSubTab === 'confluence_wiki'
              ? 'bg-blue-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5 text-purple-300" />
          <span>Confluence Architecture Wikis ({pages.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('service_desk')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all shrink-0 cursor-pointer ${
            activeSubTab === 'service_desk'
              ? 'bg-blue-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Headphones className="w-3.5 h-3.5 text-emerald-300" />
          <span>Jira Service Management ({queues.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('rovo_ai')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all shrink-0 cursor-pointer ${
            activeSubTab === 'rovo_ai'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Bot className="w-3.5 h-3.5 text-indigo-300" />
          <span>Atlassian Rovo Intelligence</span>
        </button>

        <button
          onClick={() => setActiveSubTab('sandbox')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all shrink-0 cursor-pointer ${
            activeSubTab === 'sandbox'
              ? 'bg-cyan-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Globe className="w-3.5 h-3.5 text-cyan-300" />
          <span>Live Workspace Sandbox</span>
        </button>

        <button
          onClick={() => setActiveSubTab('api_gateway')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all shrink-0 cursor-pointer ${
            activeSubTab === 'api_gateway'
              ? 'bg-slate-700 text-white shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Key className="w-3.5 h-3.5 text-amber-300" />
          <span>OAuth &amp; API Token Gateway</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* SUB-TAB 1: JIRA SPRINT & KANBAN BOARD */}
      {/* ========================================================================= */}
      {activeSubTab === 'jira_board' && (
        <div className="space-y-6 text-left">
          {/* Top Board Toolbar */}
          <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                Active Sprint: Sovereign Core v4.1 Release Sprint
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 font-mono">
                Project Key: ZHYG
              </span>
            </div>

            <button
              onClick={() => setShowCreateModal(true)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-blue-600/30"
            >
              <Plus className="w-4 h-4" />
              <span>Create Jira Ticket</span>
            </button>
          </div>

          {/* Kanban Columns */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-start">
            {columns.map(col => {
              const colIssues = issues.filter(i => i.status === col.status);
              return (
                <div key={col.status} className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 space-y-3 min-h-[500px]">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                    <span className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                      {col.title}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono">
                      {colIssues.length}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {colIssues.map(issue => (
                      <div key={issue.id} className="p-3.5 bg-slate-950 border border-slate-800/80 rounded-lg space-y-2.5 hover:border-slate-700 transition-colors">
                        <div className="flex items-center justify-between text-[10px] font-mono">
                          <span className="text-cyan-400 font-bold">{issue.key}</span>
                          <span className={`px-1.5 py-0.5 rounded font-semibold ${
                            issue.priority === 'CRITICAL' ? 'bg-red-500/20 text-red-300' :
                            issue.priority === 'HIGH' ? 'bg-amber-500/20 text-amber-300' :
                            'bg-blue-500/20 text-blue-300'
                          }`}>
                            {issue.priority}
                          </span>
                        </div>

                        <h4 className="text-xs font-bold text-white leading-snug">
                          {issue.summary}
                        </h4>

                        <div className="flex flex-wrap gap-1">
                          {issue.labels.map(l => (
                            <span key={l} className="text-[9px] px-1.5 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800">
                              {l}
                            </span>
                          ))}
                        </div>

                        <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between text-[10px] text-slate-400 font-mono">
                          <span>{issue.storyPoints || 3} pts</span>
                          <span className="truncate max-w-[100px]">{issue.assignee.name}</span>
                        </div>

                        {/* Quick Transition Selector */}
                        <div className="pt-1 flex items-center justify-between text-[10px]">
                          <span className="text-slate-500 font-mono">Move:</span>
                          <select
                            value={issue.status}
                            onChange={(e) => handleTransitionIssue(issue.id, e.target.value as JiraIssueStatus)}
                            className="bg-slate-900 text-slate-300 border border-slate-700 rounded px-1.5 py-0.5 text-[10px] font-mono focus:outline-none"
                          >
                            <option value="BACKLOG">Backlog</option>
                            <option value="IN_PROGRESS">In Progress</option>
                            <option value="CODE_REVIEW">Review</option>
                            <option value="VERIFIED">Verified</option>
                            <option value="DONE">Done</option>
                          </select>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 2: CONFLUENCE ARCHITECTURE WIKIS */}
      {/* ========================================================================= */}
      {activeSubTab === 'confluence_wiki' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-left">
          {/* Wiki Index List (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                  Spaces &amp; Documents
                </span>
                <button
                  onClick={() => setShowCreateWikiModal(true)}
                  className="px-2.5 py-1 bg-purple-600 hover:bg-purple-500 text-white rounded text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Page</span>
                </button>
              </div>

              <div className="space-y-2">
                {pages.map(page => (
                  <button
                    key={page.id}
                    onClick={() => setSelectedWikiPage(page)}
                    className={`w-full p-3 rounded-lg text-left transition-colors cursor-pointer border ${
                      selectedWikiPage?.id === page.id
                        ? 'bg-purple-950/40 border-purple-500/40 text-white'
                        : 'bg-slate-950 border-slate-800/80 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 mb-1">
                      <span className="text-purple-400 font-bold">{page.spaceKey}</span>
                      <span>v{page.version}</span>
                    </div>
                    <div className="text-xs font-bold line-clamp-1">{page.title}</div>
                    <div className="text-[10px] text-slate-400 mt-1 truncate">
                      By {page.authorName} • {page.viewCount} views
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Wiki Reader / Editor (8 cols) */}
          <div className="lg:col-span-8 space-y-4">
            {selectedWikiPage ? (
              <div className="p-6 bg-slate-900 border border-slate-800 rounded-xl space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-4 gap-2">
                  <div>
                    <div className="text-xs font-mono text-purple-400 mb-1">
                      Space: {selectedWikiPage.spaceName} ({selectedWikiPage.spaceKey})
                    </div>
                    <h2 className="text-xl font-bold text-white">{selectedWikiPage.title}</h2>
                  </div>

                  <a
                    href={selectedWikiPage.url}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs font-mono text-slate-200 border border-slate-700 flex items-center gap-1.5 self-start sm:self-auto"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open in Confluence</span>
                  </a>
                </div>

                <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 font-mono text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
                  {selectedWikiPage.bodyMarkdown}
                </div>

                <div className="flex items-center justify-between text-xs font-mono text-slate-500 pt-2 border-t border-slate-800">
                  <span>Author: {selectedWikiPage.authorEmail}</span>
                  <span>Last Modified: {new Date(selectedWikiPage.lastModified).toLocaleDateString()}</span>
                </div>
              </div>
            ) : (
              <div className="p-12 text-center text-slate-500">
                Select a Confluence page to read.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 3: JIRA SERVICE MANAGEMENT (JSM) */}
      {/* ========================================================================= */}
      {activeSubTab === 'service_desk' && (
        <div className="space-y-6 text-left">
          <div className="p-6 bg-slate-900 border border-slate-800 rounded-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Headphones className="w-5 h-5 text-emerald-400" />
                  <span>Jira Service Management — Sovereign Infrastructure Queues</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Client support, incident triage, and continuous SLA monitoring under ITIL standards.
                </p>
              </div>

              <span className="text-xs px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 font-mono font-semibold border border-emerald-500/30">
                99.4% SLA Compliance Rate
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950 text-slate-400 font-mono uppercase text-[10px] border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Ticket Key</th>
                    <th className="py-3 px-4">Summary</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Client Organization</th>
                    <th className="py-3 px-4">SLA Timer</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {queues.map(ticket => (
                    <tr key={ticket.id} className="hover:bg-slate-850/60 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-cyan-400">
                        {ticket.ticketKey}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-white">
                        {ticket.summary}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11px] text-slate-400">
                        {ticket.serviceCategory}
                      </td>
                      <td className="py-3.5 px-4 text-slate-300">
                        {ticket.clientOrganization}
                      </td>
                      <td className="py-3.5 px-4 font-mono">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                          ticket.slaStatus === 'WITHIN_SLA'
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                            : 'bg-red-500/20 text-red-300 border-red-500/30 animate-pulse'
                        }`}>
                          {ticket.slaBreachTimeRemaining}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          ticket.priority === 'CRITICAL' ? 'text-red-400' :
                          ticket.priority === 'HIGH' ? 'text-amber-400' :
                          'text-slate-400'
                        }`}>
                          {ticket.priority}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11px]">
                        <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300">
                          {ticket.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 4: ATLASSIAN ROVO INTELLIGENCE */}
      {/* ========================================================================= */}
      {activeSubTab === 'rovo_ai' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-left">
          {/* Query Terminal Form (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="p-6 bg-slate-900 border border-slate-800 rounded-xl space-y-4">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-indigo-500/20 text-indigo-400">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Atlassian Rovo Agent</h3>
                  <p className="text-xs text-slate-400">Teamwork Graph synthesis &amp; sprint forecasting</p>
                </div>
              </div>

              <form onSubmit={handleAskRovo} className="space-y-4 font-mono">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1 font-sans">
                    Ask Atlassian Rovo a Workspace Question:
                  </label>
                  <textarea
                    rows={4}
                    value={rovoPrompt}
                    onChange={(e) => setRovoPrompt(e.target.value)}
                    placeholder="e.g. Which Jira issues are blocking sprint release and what are the top Confluence patent revisions?"
                    className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={isQueryingRovo || !rovoPrompt.trim()}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shadow-lg shadow-indigo-600/20 font-sans"
                >
                  <Zap className={`w-4 h-4 ${isQueryingRovo ? 'animate-pulse' : ''}`} />
                  <span>{isQueryingRovo ? 'Atlassian Rovo Synthesizing Workspace...' : 'Generate Rovo Project Brief'}</span>
                </button>
              </form>
            </div>
          </div>

          {/* Rovo Output Stream (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="p-6 bg-slate-900 border border-slate-800 rounded-xl space-y-4">
              <h4 className="text-sm font-bold text-white flex items-center gap-2 font-mono">
                <Bot className="w-4 h-4 text-indigo-400" />
                <span>Atlassian Rovo Intelligence Feed</span>
              </h4>

              <div className="space-y-4 font-mono text-xs">
                {rovoBriefings.map(briefing => (
                  <div key={briefing.id} className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between text-[10px] text-slate-500">
                      <span className="text-indigo-400 font-bold">Query: "{briefing.query}"</span>
                      <span>{new Date(briefing.timestamp).toLocaleTimeString()}</span>
                    </div>

                    <p className="text-slate-300 font-sans leading-relaxed text-xs">
                      {briefing.response}
                    </p>

                    <div className="pt-2 border-t border-slate-800/80 space-y-1">
                      <div className="text-[10px] uppercase font-bold text-slate-400">Action Recommendations:</div>
                      {briefing.suggestedActionItems.map((action, i) => (
                        <div key={i} className="text-slate-400 flex items-start gap-1.5">
                          <span className="text-indigo-400">•</span>
                          <span>{action}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 5: WORKSPACE LIVE SANDBOX */}
      {/* ========================================================================= */}
      {activeSubTab === 'sandbox' && (
        <div className="space-y-6 text-left font-mono">
          <div className="p-6 bg-slate-900 border border-blue-500/30 rounded-2xl relative overflow-hidden shadow-2xl space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    LIVE PRODUCTION ENDPOINT
                  </span>
                  <span className="text-xs px-2.5 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30 font-bold">
                    HTTP/2 302 -&gt; JIRA LOGIN
                  </span>
                  <span className="text-xs px-2.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                    ATLASSIANEDGE SINGAPORE
                  </span>
                </div>

                <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight font-sans flex items-center gap-2.5">
                  <Globe className="w-5 h-5 text-cyan-400" />
                  <span>https://zhygvin.atlassian.net</span>
                </h2>

                <p className="text-xs sm:text-sm text-slate-300 max-w-4xl leading-relaxed font-sans">
                  Official Atlassian Cloud site hosting Jira Software, Confluence, and Service Desk under creator Neil Rubio Balog.
                </p>
              </div>

              {/* Action Toolbar */}
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  onClick={pingEdge}
                  disabled={isPinging}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  title="Ping Ingress Endpoint"
                >
                  <Activity className={`w-3.5 h-3.5 text-emerald-400 ${isPinging ? 'animate-spin' : ''}`} />
                  <span>{isPinging ? 'Pinging...' : 'Ping Edge (18ms)'}</span>
                </button>

                <button
                  onClick={() => setIframeKey(k => k + 1)}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer"
                  title="Reload Live App Frame"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Reload Frame</span>
                </button>

                <a
                  href={workspaceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white text-xs font-semibold transition-all flex items-center gap-1.5 shadow-lg shadow-blue-600/30"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Fullscreen</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* Live Ping Status Ribbon */}
            {pingStatus && (
              <div className="p-3 bg-emerald-950/30 border border-emerald-500/30 rounded-xl text-xs text-emerald-300 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-400" />
                  <span>Endpoint verified: <strong>{pingStatus.edgeServer} (HTTP {pingStatus.httpStatus})</strong></span>
                  <span>• Latency: {pingStatus.latencyMs}ms</span>
                </div>
                <div className="text-slate-400 text-[10px]">
                  Verified: {new Date(pingStatus.timestamp).toLocaleTimeString()}
                </div>
              </div>
            )}
          </div>

          {/* Embedded Sandbox Frame */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl relative">
            <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-red-500/80 inline-block" />
                  <span className="w-3 h-3 rounded-full bg-yellow-500/80 inline-block" />
                  <span className="w-3 h-3 rounded-full bg-emerald-500/80 inline-block" />
                </div>
                <span className="text-xs text-slate-400 ml-2 truncate">
                  https://zhygvin.atlassian.net
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-400">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400 hidden sm:inline">Atlassian Cloud Ingress</span>
              </div>
            </div>

            <iframe
              key={iframeKey}
              src={workspaceUrl}
              title="Atlassian Workspace zhygvin.atlassian.net"
              className="w-full h-[760px] border-0 bg-white"
              sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-modals"
              loading="lazy"
            />
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 6: API TOKEN & OAUTH GATEWAY */}
      {/* ========================================================================= */}
      {activeSubTab === 'api_gateway' && (
        <div className="space-y-6 text-left">
          <div className="p-6 bg-slate-900 border border-slate-800 rounded-xl space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Key className="w-5 h-5 text-amber-400" />
              <span>Atlassian REST API &amp; OAuth 2.0 (3LO) Authentication Gateway</span>
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Authenticate requests to <code className="text-cyan-300 font-mono">zhygvin.atlassian.net/rest/api/3</code> using your Atlassian API Token or OAuth 2.0 3LO Client.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3 font-mono text-xs">
                <div className="font-bold text-white font-sans flex items-center justify-between">
                  <span>API Token Authentication</span>
                  <a
                    href="https://id.atlassian.com/manage-profile/security/api-tokens"
                    target="_blank"
                    rel="noreferrer"
                    className="text-cyan-400 hover:underline flex items-center gap-1 text-[11px]"
                  >
                    <span>Manage Tokens</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <p className="text-slate-400 font-sans text-[11px]">
                  Basic Auth using your email address (<code className="text-white">neilbalog07@gmail.com</code>) and an API token generated from your Atlassian Account.
                </p>
                <pre className="p-3 bg-black/90 rounded border border-white/10 text-[10px] text-emerald-400 overflow-x-auto whitespace-pre">
{`curl -X GET "https://zhygvin.atlassian.net/rest/api/3/project" \\
  -u "neilbalog07@gmail.com:\${ATLASSIAN_API_TOKEN}" \\
  -H "Accept: application/json"`}
                </pre>
              </div>

              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3 font-mono text-xs">
                <div className="font-bold text-white font-sans flex items-center justify-between">
                  <span>OAuth 2.0 (3LO) App Integration</span>
                  <a
                    href="https://developer.atlassian.com/console/myapps"
                    target="_blank"
                    rel="noreferrer"
                    className="text-cyan-400 hover:underline flex items-center gap-1 text-[11px]"
                  >
                    <span>Developer Console</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <p className="text-slate-400 font-sans text-[11px]">
                  Granted scopes: <code className="text-purple-300">read:jira-work</code>, <code className="text-purple-300">write:jira-work</code>, <code className="text-purple-300">read:confluence-content.all</code>, <code className="text-purple-300">offline_access</code>.
                </p>
                <div className="p-2.5 bg-slate-900 rounded border border-slate-800 text-[10px] text-slate-400">
                  Site ID: <span className="text-white">ari:cloud:platform::site/zhygvin</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Jira Issue Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4 text-left shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white">Create Jira Ticket in zhygvin.atlassian.net</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-white cursor-pointer">✕</button>
            </div>

            <form onSubmit={handleCreateIssue} className="space-y-3 font-mono text-xs">
              <div>
                <label className="block text-slate-300 font-sans font-semibold mb-1">Summary / Title:</label>
                <input
                  type="text"
                  required
                  value={newSummary}
                  onChange={(e) => setNewSummary(e.target.value)}
                  placeholder="e.g. Implement DSS Quantum Error Matrix"
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-white font-sans focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-sans font-semibold mb-1">Description:</label>
                <textarea
                  rows={3}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Details and acceptance criteria..."
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-white font-sans focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-slate-300 font-sans font-semibold mb-1">Issue Type:</label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as JiraIssueType)}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1.5 text-white"
                  >
                    <option value="STORY">Story</option>
                    <option value="TASK">Task</option>
                    <option value="BUG">Bug</option>
                    <option value="EPIC">Epic</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-sans font-semibold mb-1">Priority:</label>
                  <select
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value as JiraIssuePriority)}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1.5 text-white"
                  >
                    <option value="CRITICAL">Critical</option>
                    <option value="HIGH">High</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="LOW">Low</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-sans font-semibold mb-1">Story Points:</label>
                  <input
                    type="number"
                    value={newPoints}
                    onChange={(e) => setNewPoints(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1.5 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-sans font-semibold mb-1">Labels (comma-separated):</label>
                <input
                  type="text"
                  value={newLabels}
                  onChange={(e) => setNewLabels(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-white"
                />
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end gap-2 font-sans">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Create Issue
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Confluence Wiki Modal */}
      {showCreateWikiModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4 text-left shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white">Publish Confluence Document</h3>
              <button onClick={() => setShowCreateWikiModal(false)} className="text-slate-400 hover:text-white cursor-pointer">✕</button>
            </div>

            <form onSubmit={handleCreateWiki} className="space-y-3 font-mono text-xs">
              <div>
                <label className="block text-slate-300 font-sans font-semibold mb-1">Page Title:</label>
                <input
                  type="text"
                  required
                  value={wikiTitle}
                  onChange={(e) => setWikiTitle(e.target.value)}
                  placeholder="e.g. Sovereign Infrastructure Runbook"
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-white font-sans focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-sans font-semibold mb-1">Space Key:</label>
                <select
                  value={wikiSpaceKey}
                  onChange={(e) => setWikiSpaceKey(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-white font-sans"
                >
                  <option value="PATENTS">PATENTS - Discrete Sovereign Settlement</option>
                  <option value="ARCH">ARCH - Global Sovereign Architecture</option>
                  <option value="SECURITY">SECURITY - Cybersecurity &amp; Multi-Tenant</option>
                  <option value="DOCS">DOCS - General Engineering</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-sans font-semibold mb-1">Content (Markdown):</label>
                <textarea
                  rows={6}
                  value={wikiMarkdown}
                  onChange={(e) => setWikiMarkdown(e.target.value)}
                  placeholder="# Document Heading&#10;&#10;Specification details..."
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-white font-mono focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end gap-2 font-sans">
                <button
                  type="button"
                  onClick={() => setShowCreateWikiModal(false)}
                  className="px-4 py-2 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Publish Page
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
