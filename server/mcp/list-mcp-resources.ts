/**
 * list_mcp_resources (ListMcpResources)
 *
 * list_mcp_resources retrieves a list of all available resources from connected MCP servers.
 * This is primarily a discovery tool that helps the model understand what external data sources
 * are available for reference.
 *
 * Tool name: list_mcp_resources
 * Display name: List MCP Resources
 * Kind: Search
 * File: list-mcp-resources.ts
 * Parameters:
 *   serverName (string, optional): An optional filter to list resources from a specific server.
 * Behavior:
 *   Iterates through all connected MCP servers.
 *   Fetches the list of resources each server exposes.
 *   Formats the results into a plain-text list of URIs and descriptions.
 * Output (llmContent): A formatted list of available resources, including their URI, server name, and optional description.
 * Confirmation: No. This is a read-only discovery tool.
 */

import { listMcpResources } from '../mcpResourcesService';
import type { ListMcpResourcesParams, ListMcpResourcesResult } from '../../src/types/mcpResources';

export const listMcpResourcesToolDefinition = {
  name: 'list_mcp_resources',
  displayName: 'List MCP Resources',
  kind: 'Search',
  file: 'list-mcp-resources.ts',
  confirmation: false,
  parameters: {
    type: 'object',
    properties: {
      serverName: {
        type: 'string',
        description: 'An optional filter to list resources from a specific server.',
      },
    },
  },
};

export async function executeListMcpResources(params?: ListMcpResourcesParams): Promise<{
  llmContent: string;
  result: ListMcpResourcesResult;
}> {
  const result = listMcpResources(params);
  return {
    llmContent: result.formattedOutput,
    result,
  };
}

export default executeListMcpResources;
