import Ajv, { type ErrorObject } from 'ajv'

export interface SchemaValidationIssue {
  path: string
  keyword: string
  message: string
}

export interface SchemaValidationResult {
  valid: boolean
  error?: string
  issues: SchemaValidationIssue[]
}

const ajv = new Ajv({ allErrors: true, strict: false })

function mapErrors(errors: ErrorObject[] | null | undefined): SchemaValidationIssue[] {
  if (!errors) return []
  return errors.map((err) => ({
    path: err.instancePath || '/',
    keyword: err.keyword,
    message: err.message || 'Validation failed',
  }))
}

export function validateWithSchema(rawJson: string, rawSchema: string): SchemaValidationResult {
  if (!rawJson.trim()) {
    return { valid: false, error: 'JSON payload is empty.', issues: [] }
  }
  if (!rawSchema.trim()) {
    return { valid: false, error: 'JSON Schema is empty.', issues: [] }
  }

  let payload: unknown
  try {
    payload = JSON.parse(rawJson)
  } catch (err: unknown) {
    return {
      valid: false,
      error: `JSON payload syntax error: ${err instanceof Error ? err.message : String(err)}`,
      issues: [],
    }
  }

  let schema: Record<string, unknown>
  try {
    const parsedSchema: unknown = JSON.parse(rawSchema)
    if (parsedSchema === null || typeof parsedSchema !== 'object' || Array.isArray(parsedSchema)) {
      return { valid: false, error: 'JSON Schema must be a JSON object.', issues: [] }
    }
    schema = parsedSchema as Record<string, unknown>
  } catch (err: unknown) {
    return {
      valid: false,
      error: `JSON Schema syntax error: ${err instanceof Error ? err.message : String(err)}`,
      issues: [],
    }
  }

  try {
    const validate = ajv.compile(schema)
    const valid = Boolean(validate(payload))
    return {
      valid,
      issues: valid ? [] : mapErrors(validate.errors),
    }
  } catch (err: unknown) {
    return {
      valid: false,
      error: `Invalid JSON Schema: ${err instanceof Error ? err.message : String(err)}`,
      issues: [],
    }
  }
}
