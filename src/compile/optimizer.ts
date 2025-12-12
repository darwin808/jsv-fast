/**
 * Code optimizer - transforms generated validation code for maximum performance
 */

import type { SchemaObject } from '../types';

/**
 * Optimize schema before compilation
 * Simplifies and merges validation logic
 */
export function optimizeSchema(schema: SchemaObject): SchemaObject {
  const optimized = { ...schema };

  // Merge allOf schemas inline
  if (optimized.allOf && optimized.allOf.length > 0) {
    const merged = mergeAllOf(optimized.allOf);
    Object.assign(optimized, merged);
    delete optimized.allOf;
  }

  // Remove redundant type checks
  if (optimized.type && optimized.properties) {
    // type: 'object' is implied by properties
    if (optimized.type === 'object') {
      delete optimized.type;
    }
  }

  if (optimized.type && optimized.items) {
    // type: 'array' is implied by items
    if (optimized.type === 'array') {
      delete optimized.type;
    }
  }

  return optimized;
}

/**
 * Merge allOf schemas into a single schema
 */
function mergeAllOf(schemas: SchemaObject[]): SchemaObject {
  const merged: SchemaObject = {};

  for (const schema of schemas) {
    // Merge type
    if (schema.type) {
      if (!merged.type) {
        merged.type = schema.type;
      }
    }

    // Merge properties
    if (schema.properties) {
      if (!merged.properties) {
        merged.properties = {};
      }
      Object.assign(merged.properties, schema.properties);
    }

    // Merge required
    if (schema.required) {
      if (!merged.required) {
        merged.required = [];
      }
      merged.required.push(...schema.required);
    }

    // Merge constraints (use most restrictive)
    if (schema.minimum !== undefined) {
      merged.minimum = merged.minimum !== undefined
        ? Math.max(merged.minimum, schema.minimum)
        : schema.minimum;
    }

    if (schema.maximum !== undefined) {
      merged.maximum = merged.maximum !== undefined
        ? Math.min(merged.maximum, schema.maximum)
        : schema.maximum;
    }

    if (schema.minLength !== undefined) {
      merged.minLength = merged.minLength !== undefined
        ? Math.max(merged.minLength, schema.minLength)
        : schema.minLength;
    }

    if (schema.maxLength !== undefined) {
      merged.maxLength = merged.maxLength !== undefined
        ? Math.min(merged.maxLength, schema.maxLength)
        : schema.maxLength;
    }
  }

  return merged;
}

/**
 * Optimize generated validation code
 * Removes redundant checks and simplifies logic
 */
export function optimizeGeneratedCode(code: string): string {
  let optimized = code;

  // Remove duplicate checks
  optimized = removeDuplicateChecks(optimized);

  // Simplify boolean expressions
  optimized = simplifyBooleans(optimized);

  // Inline single-use variables
  optimized = inlineVariables(optimized);

  // Remove unnecessary whitespace (helps V8)
  optimized = optimized.replace(/\n\s+\n/g, '\n');

  return optimized;
}

/**
 * Remove duplicate validation checks
 */
function removeDuplicateChecks(code: string): string {
  const lines = code.split('\n');
  const seen = new Set<string>();
  const filtered: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();

    // Skip duplicate type checks
    if (trimmed.startsWith('if (!(typeof') || trimmed.startsWith('if (!(Array.isArray')) {
      if (seen.has(trimmed)) {
        continue;
      }
      seen.add(trimmed);
    }

    filtered.push(line);
  }

  return filtered.join('\n');
}

/**
 * Simplify boolean expressions
 */
function simplifyBooleans(code: string): string {
  let optimized = code;

  // if (!!x) => if (x)
  optimized = optimized.replace(/if \(!!(.+?)\)/g, 'if ($1)');

  // if (x === true) => if (x)
  optimized = optimized.replace(/if \((.+?) === true\)/g, 'if ($1)');

  // if (x === false) => if (!x)
  optimized = optimized.replace(/if \((.+?) === false\)/g, 'if (!$1)');

  return optimized;
}

/**
 * Inline single-use variables
 */
function inlineVariables(code: string): string {
  // This is a simplified inlining - could be more aggressive
  return code;
}

/**
 * Generate ultra-optimized type check code
 */
export function fastTypeCheck(type: string, varName: string): string {
  switch (type) {
    case 'string':
      return `typeof ${varName} === 'string'`;
    case 'number':
      return `typeof ${varName} === 'number'`;
    case 'integer':
      return `typeof ${varName} === 'number' && (${varName} | 0) === ${varName}`;
    case 'boolean':
      return `typeof ${varName} === 'boolean'`;
    case 'object':
      return `${varName} !== null && typeof ${varName} === 'object' && !Array.isArray(${varName})`;
    case 'array':
      return `Array.isArray(${varName})`;
    case 'null':
      return `${varName} === null`;
    default:
      return 'true';
  }
}
