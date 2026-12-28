import { APIError as ManagementError } from "@knocklabs/mgmt";
import { APIError } from "@knocklabs/node";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { KnockClient } from "../lib/knock-client.js";
import { isToolFailure, type KnockTool } from "../lib/knock-tool.js";
import { Config } from "../types.js";

export class KnockMcpServer extends McpServer {
  constructor(knockClient: KnockClient, config: Config, tools: KnockTool[]) {
    super({ name: "Knock", version: PACKAGE_VERSION });

    tools.forEach((tool) => {
      const toolParams = tool.parameters ?? z.object({});

      this.tool(
        tool.method,
        tool.description,
        toolParams.shape,
        async (arg: unknown) => {
          const res = await tool.bindExecute(knockClient, config)(arg);

          if (isToolFailure(res)) {
            // Error messages can contain response data.
            const { error } = res;
            let text = "Knock API request failed.";
            if (error instanceof APIError || error instanceof ManagementError) {
              text = error.status
                ? `Knock API request failed (HTTP ${error.status}).`
                : "Knock API request failed.";
            }
            return {
              isError: true,
              content: [{ type: "text" as const, text }],
            };
          }

          return {
            content: [{ type: "text" as const, text: JSON.stringify(res) }],
          };
        }
      );
    });
  }
}
