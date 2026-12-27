/**
 * read_mcp_resource (ReadMcpResource)
 *
 * read_mcp_resource retrieves the content of a specific resource identified by its URI.
 *
 * Tool name: read_mcp_resource
 * Display name: Read MCP Resource
 * Kind: Read
 * File: read-mcp-resource.ts
 * Parameters:
 *   uri (string, required): The URI of the MCP resource to read.
 * Behavior:
 *   Locates the resource and its associated server by URI.
 *   Calls the server's resources/read method.
 *   Processes the response, extracting text or binary data.
 * Output (llmContent): The content of the resource. For binary data, it returns a placeholder indicating the data type.
 * Confirmation: No. This is a read-only retrieval tool.
 */

import { readMcpResource } from '../mcpResourcesService';
import type { ReadMcpResourceParams, ReadMcpResourceResult } from '../../src/types/mcpResources';

export const readMcpResourceToolDefinition = {
  name: 'read_mcp_resource',
  displayName: 'Read MCP Resource',
  kind: 'Read',
  file: 'read-mcp-resource.ts',
  confirmation: false,
  parameters: {
    type: 'object',
    required: ['uri'],
    properties: {
      uri: {
        type: 'string',
        description: 'The URI of the MCP resource to read.',
      },
    },
  },
};

export async function executeReadMcpResource(params: ReadMcpResourceParams): Promise<{
  llmContent: string;
  result: ReadMcpResourceResult;
}> {
  const result = readMcpResource(params);
  const content = result.text || result.binaryPlaceholder || `[Binary data: ${result.mimeType}, ${result.sizeBytes} bytes]`;
  return {
    llmContent: content,
    result,
  };
}

export default executeReadMcpResource;
