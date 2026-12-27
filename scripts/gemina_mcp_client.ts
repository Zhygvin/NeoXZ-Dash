/**
 * Connect to the Gemina MCP server using `@modelcontextprotocol/client` (v2.6.0)
 * over Streamable HTTP with `X-API-Key` authentication.
 *
 * Set your API key in the AI Studio Secrets panel or shell before running:
 *   export GEMINA_API_KEY="<your-gemina-api-key>"
 *
 * Run:
 *   npx tsx scripts/gemina_mcp_client.ts
 */
import {
  Client,
  StreamableHTTPClientTransport,
} from '@modelcontextprotocol/client';

const GEMINA_MCP_URL = 'https://api.gemina.co/api/v1/mcp/';

async function main() {
  const apiKey = process.env.GEMINA_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      'Set GEMINA_API_KEY to your Gemina API key (AI Studio Secrets panel or shell env).'
    );
  }

  const transport = new StreamableHTTPClientTransport(new URL(GEMINA_MCP_URL), {
    requestInit: { headers: { 'X-API-Key': apiKey } },
  });
  const client = new Client({ name: 'neoxz-gemina-client', version: '1.0.0' });

  try {
    await client.connect(transport);
    const { tools } = await client.listTools();
    console.log(
      'Gemina MCP tools:',
      tools.map((tool) => tool.name)
    );
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
