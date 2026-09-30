/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Mintlify AI Documentation & MCP Infrastructure Types
 * Integration Reference: https://claude.ai/directory/mintlify & https://mintlify.com
 * NEOXZ Engineering Inc.
 */

export interface MintConfig {
  name: string;
  logo: {
    dark: string;
    light: string;
    href: string;
  };
  favicon: string;
  colors: {
    primary: string;
    light: string;
    dark: string;
    anchors: {
      from: string;
      to: string;
    };
  };
  topbarLinks: Array<{
    name: string;
    url: string;
  }>;
  topbarCtaButton: {
    type: string;
    name: string;
    url: string;
  };
  tabs: Array<{
    name: string;
    url: string;
  }>;
  navigation: Array<{
    group: string;
    pages: string[];
  }>;
  api?: {
    baseUrl: string;
    auth: {
      method: 'bearer' | 'key' | 'basic';
      name: string;
    };
  };
  search?: {
    prompt: string;
  };
  footerSocials?: Record<string, string>;
}

export interface MintDocPage {
  slug: string;
  title: string;
  sidebarTitle?: string;
  description: string;
  group: string;
  tab: string;
  category: 'guide' | 'api-endpoint' | 'architecture' | 'mcp-tool' | 'protocol';
  apiMethod?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  apiEndpoint?: string;
  contentMdx: string;
  lastUpdated: string;
  author: string;
  status: 'published' | 'draft' | 'synced';
}

export interface MintMcpTool {
  name: string;
  description: string;
  parameters: Record<string, any>;
  type: 'search' | 'admin' | 'generation';
}

export interface MintMcpServerStatus {
  searchMcp: {
    status: 'connected' | 'offline';
    endpoint: string;
    queriesServed: number;
    avgLatencyMs: number;
    lastHeartbeat: string;
  };
  adminMcp: {
    status: 'connected' | 'offline';
    endpoint: string;
    prAutomationsCount: number;
    authLevel: 'full-admin' | 'review-only';
    lastWrite: string;
  };
}

export interface MintAnalytics {
  totalPageViews: number;
  aiSearchQueries: number;
  groundingAccuracyPercent: number;
  apiCallsFromPlayground: number;
  activeDocumentsCount: number;
  mcpClientsConnected: Array<{
    client: 'Claude Code' | 'Claude Desktop' | 'Cursor' | 'IBM Bob IDE' | 'Zed';
    status: 'active' | 'idle';
    lastQuery: string;
  }>;
}
