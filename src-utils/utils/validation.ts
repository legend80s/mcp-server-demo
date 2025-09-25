import Joi from "joi"

/**
 * Validation schemas for different request types
 */
export const validationSchemas = {
  // Component-related schemas
  componentName: Joi.object({
    componentName: Joi.string()
      .required()
      .min(1)
      .max(100)
      .description("Name of the shadcn/ui component"),
  }),
}

/**
 * Validate request parameters against a schema
 * @param schema Joi schema to validate against
 * @param params Parameters to validate
 * @returns Validated parameters
 * @throws ValidationError if validation fails
 */
export function validateRequest<T>(schema: Joi.ObjectSchema, params: any): T {
  try {
    const { error, value } = schema.validate(params, {
      abortEarly: false,
      stripUnknown: true,
      allowUnknown: false,
    })

    if (error) {
      const errorMessages = error.details
        .map((detail) => `${detail.path.join(".")}: ${detail.message}`)
        .join(", ")

      throw new Error(`Validation failed: ${errorMessages}`)
    }

    return value as T
  } catch (error) {
    if (error instanceof Error) {
      throw error
    }
    throw new Error(
      `Unexpected validation error: ${error instanceof Error ? error.message : String(error)}`,
    )
  }
}

/**
 * Get validation schema for a specific method
 * @param method Method name
 * @returns Joi schema or undefined
 */
export function getValidationSchema(
  method: string,
): Joi.ObjectSchema | undefined {
  const schemaMap: Record<string, Joi.ObjectSchema> = {
    // Component methods
    get_component: validationSchemas.componentName,
  }

  return schemaMap[method]
}

/**
 * Validate and sanitize input parameters
 * @param method Method name
 * @param params Parameters to validate
 * @returns Validated and sanitized parameters
 */
export function validateAndSanitizeParams<T>(method: string, params: any): T {
  const schema = getValidationSchema(method)

  if (!schema) {
    // If no specific schema found, return params as-is
    return params as T
  }

  return validateRequest<T>(schema, params)
}
