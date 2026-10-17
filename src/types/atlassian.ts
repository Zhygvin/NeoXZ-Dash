export type JiraIssueStatus = 'BACKLOG' | 'SELECTED' | 'IN_PROGRESS' | 'CODE_REVIEW' | 'VERIFIED' | 'DONE';
export type JiraIssuePriority = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
export type JiraIssueType = 'STORY' | 'TASK' | 'BUG' | 'EPIC' | 'INCIDENT';

export interface JiraIssue {
  id: string;
  key: string; // e.g. "NEOXZ-101"
  summary: string;
  description: string;
  type: JiraIssueType;
  status: JiraIssueStatus;
  priority: JiraIssuePriority;
  assignee: {
    name: string;
    email: string;
    avatarUrl?: string;
  };
  reporter: {
    name: string;
    email: string;
  };
  epicKey?: string;
  epicName?: string;
  storyPoints?: number;
  labels: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ConfluencePage {
  id: string;
  spaceKey: string; // e.g. "ARCH", "PATENTS", "SECURITY"
  spaceName: string;
  title: string;
  bodyMarkdown: string;
  authorEmail: string;
  authorName: string;
  version: number;
  lastModified: string;
  url: string;
  viewCount: number;
}

export interface JsmServiceQueueItem {
  id: string;
  ticketKey: string;
  summary: string;
  serviceCategory: 'INFRASTRUCTURE' | 'IDENTITY_DSS' | 'PAYMENT_GATEWAY' | 'PERIMETER_CAD';
  clientOrganization: string;
  slaBreachTimeRemaining: string; // e.g. "3h 45m"
  slaStatus: 'WITHIN_SLA' | 'AT_RISK' | 'BREACHED';
  priority: 'CRITICAL' | 'HIGH' | 'NORMAL';
  status: 'WAITING_FOR_SUPPORT' | 'IN_TRIAGE' | 'RESOLVED';
  createdTime: string;
}

export interface AtlassianRovoBriefing {
  id: string;
  timestamp: string;
  query: string;
  response: string;
  suggestedActionItems: string[];
  referencedKeys: string[];
}

export interface AtlassianWorkspaceStatus {
  domain: string; // "zhygvin.atlassian.net"
  fullUrl: string; // "https://zhygvin.atlassian.net"
  founderEmail: string; // "neilbalog07@gmail.com" / "neibalog07@gmail.com"
  creatorName: string; // "Neil Rubio Balog (aka NE.B.RU.)"
  siteId: string; // "ari:cloud:platform::site/zhygvin"
  edgeServer: string; // "AtlassianEdge (aws-ap-southeast-1)"
  sslActive: boolean;
  httpStatus: number;
  status: 'ONLINE_ACTIVE' | 'CONNECTED' | 'SYNCHRONIZING';
  latencyMs: number;
  connectedModules: {
    jiraSoftware: boolean;
    confluence: boolean;
    jiraServiceManagement: boolean;
    atlassianRovo: boolean;
    bitbucket: boolean;
  };
  metrics: {
    totalOpenIssues: number;
    activeSprints: number;
    confluencePagesCount: number;
    slaComplianceRate: number; // e.g. 99.4%
    velocityAvgPoints: number;
  };
  lastSyncedAt: string;
}
