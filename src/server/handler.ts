import type { Server } from "@modelcontextprotocol/sdk/server"
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from "@modelcontextprotocol/sdk/types.js"
import { resourceHandlers, resources } from "../resources/index"
import { toolHandlers } from "../tools"
import { circuitBreakers } from "../utils/circuit-breaker"
import { logError, logInfo } from "../utils/logger"
import { validateAndSanitizeParams } from "../utils/validation"
import { getResourceTemplate } from "../resource-templates"

/**
 * Wrapper function to handle requests with simple error handling
 */
async function handleRequest<T>(
  method: string,
  params: any,
  handler: (validatedParams: any) => Promise<T>,
): Promise<T> {
  try {
    // Validate and sanitize input parameters
    const validatedParams = validateAndSanitizeParams(method, params)

    // Execute the handler with circuit breaker protection for external calls
    const result = await circuitBreakers.external.execute(() =>
      handler(validatedParams),
    )

    return result
  } catch (error) {
    logError(`Error in ${method}`, error)
    throw error
  }
}

/**
 * Sets up all request handlers for the MCP server
 * Following MCP SDK 1.16.0 best practices for handler registration
 * @param server - The MCP server instance
 */
export const setupHandlers = (server: Server): void => {
  logInfo("Setting up request handlers...")
  // List available resources when clients request them
  server.setRequestHandler(ListResourcesRequestSchema, async (request) => {
    return await handleRequest("list_resources", request.params, async () => ({
      resources,
    }))
  })

  // Return resource content when clients request it
  server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
    return await handleRequest(
      "read_resource",
      request.params,
      async (validatedParams: any) => {
        const { uri } = validatedParams

        // Check if this is a static resource
        const resourceHandler =
          resourceHandlers[uri as keyof typeof resourceHandlers]
        if (resourceHandler) {
          const result = await Promise.resolve(resourceHandler())
          return {
            contentType: result.contentType,
            contents: [
              {
                uri: uri,
                text: result.content,
              },
            ],
          }
        }

        // Check if this is a generated resource from a template
        const resourceTemplateHandler = getResourceTemplate(uri)
        if (resourceTemplateHandler) {
          const result = await Promise.resolve(resourceTemplateHandler())
          return {
            contentType: result.contentType,
            contents: [
              {
                uri: uri,
                text: result.content,
              },
            ],
          }
        }

        throw new Error(`Resource not found: ${uri}`)
      },
    )
  })

  // List available tools
  server.setRequestHandler(ListToolsRequestSchema, async (request) => {
    return await handleRequest("list_tools", request.params, async () => {
      // Return the tools that are registered with the server
      const registeredTools = [
        {
          name: "get_component",
          description:
            "2 Get the source code for a specific shadcn/ui v4 component",
          inputSchema: {
            type: "object",
            properties: {
              componentName: {
                type: "string",
                description:
                  'Name of the shadcn/ui component (e.g., "accordion", "button")',
              },
            },
            required: ["componentName"],
          },
        },
      ]

      return { tools: registeredTools }
    })
  })

  // Tool request Handler - executes the requested tool with provided parameters
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    return await handleRequest(
      "call_tool",
      request.params,
      async (validatedParams: any) => {
        const { name, arguments: params } = validatedParams

        if (!name || typeof name !== "string") {
          throw new Error("Tool name is required")
        }

        const handler = toolHandlers[name as keyof typeof toolHandlers]

        if (!handler) {
          throw new Error(`Tool not found: ${name}`)
        }

        // Execute handler with circuit breaker protection
        const result = await circuitBreakers.external.execute(() =>
          Promise.resolve(handler(params || {})),
        )

        return result
      },
    )
  })

  // Add global error handler
  server.onerror = (error) => {
    logError("MCP server error", error)
  }

  logInfo("Handlers setup complete")
}
