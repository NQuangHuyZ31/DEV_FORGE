import { Validator, type OutputUnit, type Schema, type SchemaDraft } from '@cfworker/json-schema'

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

function detectDraft(schema: Record<string, unknown>): SchemaDraft {
  const uri = typeof schema.$schema === 'string' ? schema.$schema : ''
  if (uri.includes('draft-04')) return '4'
  if (uri.includes('2019-09')) return '2019-09'
  if (uri.includes('2020-12')) return '2020-12'
  return '7'
}

function mapErrors(errors: OutputUnit[]): SchemaValidationIssue[] {
  const leafErrors = errors.filter(
    (err) => !errors.some((other) => other !== err && other.instanceLocation.startsWith(`${err.instanceLocation}/`)),
  )
  const list = leafErrors.length > 0 ? leafErrors : errors
  return list.map((err) => ({
    path: err.instanceLocation.replace(/^#/, '') || '/',
    keyword: err.keyword,
    message: err.error || 'Validation failed',
  }))
}

export function validateWithSchema(rawJson: string, rawSchema: string): SchemaValidationResult {
  if (!rawJson.trim()) return { valid: false, error: 'JSON payload is empty.', issues: [] }
  if (!rawSchema.trim()) return { valid: false, error: 'JSON Schema is empty.', issues: [] }

  let payload: unknown
  try {
    payload = JSON.parse(rawJson)
  } catch (err: unknown) {
    return { valid: false, error: `JSON payload syntax error: ${err instanceof Error ? err.message : String(err)}`, issues: [] }
  }

  let schema: Schema
  try {
    const parsedSchema: unknown = JSON.parse(rawSchema)
    if (parsedSchema === null || typeof parsedSchema !== 'object' || Array.isArray(parsedSchema)) {
      return { valid: false, error: 'JSON Schema must be a JSON object.', issues: [] }
    }
    schema = parsedSchema as Schema
  } catch (err: unknown) {
    return { valid: false, error: `JSON Schema syntax error: ${err instanceof Error ? err.message : String(err)}`, issues: [] }
  }

  try {
    const validator = new Validator(schema, detectDraft(schema), false)
    const result = validator.validate(payload)
    return {
      valid: result.valid,
      issues: result.valid ? [] : mapErrors(result.errors),
    }
  } catch (err: unknown) {
    return { valid: false, error: `Invalid JSON Schema: ${err instanceof Error ? err.message : String(err)}`, issues: [] }
  }
}
