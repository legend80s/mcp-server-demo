import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js"
import { logError, logInfo } from "../utils/logger"
import { createServer } from "./createServer"
import { setupHandlers } from "./handler"

export async function start() {
  try {
    const server = createServer("1.0.0")
    setupHandlers(server)

    const transport = new StdioServerTransport()
    logInfo("Transport initialized: stdio")

    await server.connect(transport)
    logInfo("Server started successfully")
  } catch (error) {
    logError("Failed to start server", error as Error)
    process.exit(1)
  }
}
