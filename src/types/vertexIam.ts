export interface VertexPermission {
  permission: string;
  category: string;
  accessType: 'Read' | 'List' | 'Create' | 'Execute' | 'Cancel' | 'Query';
  description: string;
  resourceType: string;
  isDestructive: boolean;
  sovereignCompliant: boolean;
}

export interface VertexIamPrincipal {
  id: string;
  email: string;
  type: 'user' | 'serviceAccount' | 'group';
  status: 'ACTIVE' | 'BONDED';
  assignedAt: string;
  sovereignTier: string;
  role: string;
}

export interface VertexIamCategory {
  name: string;
  key: string;
  count: number;
  description: string;
}

export interface VertexIamRoleData {
  roleId: string;
  title: string;
  description: string;
  sourceUrl: string;
  docAnchor: string;
  version: string;
  status: 'INGESTED_ACTIVE' | 'ENFORCED' | 'SYNCED';
  ingestedAt: string;
  lastVerifiedAt: string;
  enforcedBy: string;
  projectId: string;
  sovereignEnclaveHash: string;
  complianceLevel: string;
  totalPermissions: number;
  destructivePermissions: number;
  assignedPrincipals: VertexIamPrincipal[];
  categories: VertexIamCategory[];
  permissions: VertexPermission[];
}

export interface IamSimulationRequest {
  permission: string;
  principal: string;
  resourceContext?: string;
}

export interface IamSimulationResult {
  action: string;
  principal: string;
  granted: boolean;
  status: 'ALLOWED' | 'DENIED';
  reason: string;
  roleId: string;
  matchedCategory?: string;
  timestamp: string;
  sovereignAuditTraceId: string;
}
