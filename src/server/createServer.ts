#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js"
import { capabilities } from "./capabilities"

export function createServer(version: string) {
  const server = new Server(
    {
      name: "my-mcp-server",
      version,
    },
    {
      capabilities,
    },
  )

  return server
}
