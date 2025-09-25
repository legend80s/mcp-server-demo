export const capabilities = {
  resources: {
    get_components: {
      description:
        "xx List of available shadcn/ui components that can be used in the project",
      uri: "resource:get_components",
      contentType: "text/plain",
    },
  },
  prompts: {},
  tools: {
    get_component: {
      description:
        "1 Get the source code for a specific shadcn/ui v4 component",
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
  },
}
