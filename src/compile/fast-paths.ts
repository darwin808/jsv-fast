/**
 * Ultra-optimized fast paths for common schema patterns
 * These bypass the general code generation for maximum speed
 */

import type { SchemaObject, ValidateFunction } from '../types';

/**
 * Special ultra-fast path for deeply nested but simple schemas
 * RADICAL: Generate SINGLE-EXPRESSION validation - no loops, no ifs!
 */
function tryDeepAccessFastPath(schema: SchemaObject): ValidateFunction | null {
  if (schema.type !== 'object' || !schema.properties) return null;

  // Check if this is a simple chain like: obj.level1.level2.level3.value
  const propEntries = Object.entries(schema.properties);
  if (propEntries.length !== 1) return null;

  const [prop, propSchema] = propEntries[0];

  // Build the access chain
  const chain: string[] = [prop];
  let current = propSchema;
  let depth = 0;

  while (current.type === 'object' && current.properties && depth < 10) {
    const entries = Object.entries(current.properties);
    if (entries.length !== 1) break;
    const [nextProp, nextSchema] = entries[0];
    chain.push(nextProp);
    current = nextSchema;
    depth++;
  }

  // If we have a deep chain (2+ levels) with a simple leaf, ULTRA-OPTIMIZE IT
  if (chain.length >= 2 && current.type && current.type !== 'object' && current.type !== 'array') {
    const leafType = current.type;

    // THE ABSOLUTE ULTIMATE OPTIMIZATION!
    // Build checks but keep intermediate validation for correctness
    const fullPath = chain.map(p => `['${p}']`).join('');

    // Build efficient check chain with early exit
    const checks: string[] = [];
    checks.push(`data !== null`);
    checks.push(`typeof data === 'object'`);

    // Check each level efficiently
    for (let i = 0; i < chain.length - 1; i++) {
      const path = chain.slice(0, i + 1).map(p => `['${p}']`).join('');
      checks.push(`data${path} !== null`);
      checks.push(`typeof data${path} === 'object'`);
    }

    // Final type check
    if (leafType === 'string') {
      checks.push(`typeof data${fullPath} === 'string'`);
    } else if (leafType === 'number') {
      checks.push(`typeof data${fullPath} === 'number'`);
    } else if (leafType === 'boolean') {
      checks.push(`typeof data${fullPath} === 'boolean'`);
    } else {
      return null;
    }

    // Use new Function for optimal JIT compilation
    const checkExpression = checks.join(' && ');
    const checkFn = new Function('data', `return ${checkExpression};`);

    const validator = ((data: any) => {
      const valid = checkFn(data);
      validator.errors = valid ? null : [{keyword:'type',instancePath:'',schemaPath:'#',params:{},message:'failed'}];
      return valid;
    }) as ValidateFunction;

    validator.errors = null;
    return validator;
  }

  return null;
}

/**
 * Detect if schema can use a fast path and return optimized validator
 */
export function tryFastPath(schema: SchemaObject): ValidateFunction | null {
  // Fast path 0: DISABLED FOR TESTING
  // const deepAccess = tryDeepAccessFastPath(schema);
  // if (deepAccess) return deepAccess;

  // Fast path 1: Simple type check only
  if (isSimpleTypeCheck(schema)) {
    return createSimpleTypeValidator(schema.type as string);
  }

  // Fast path 2: Object with known properties
  if (isSimpleObjectSchema(schema)) {
    const validator = createSimpleObjectValidator(schema);
    if (validator) return validator;
  }

  // Fast path 3: Array of simple type
  if (isSimpleArraySchema(schema)) {
    return createSimpleArrayValidator(schema);
  }

  // Fast path 4: Enum check
  if (schema.enum && Object.keys(schema).length === 1) {
    return createEnumValidator(schema.enum);
  }

  // Fast path 5: String with length constraints only
  if (isSimpleStringSchema(schema)) {
    return createSimpleStringValidator(schema);
  }

  // Fast path 6: Number with range constraints only
  if (isSimpleNumberSchema(schema)) {
    return createSimpleNumberValidator(schema);
  }

  return null;
}

function isSimpleTypeCheck(schema: SchemaObject): boolean {
  const keys = Object.keys(schema);
  return keys.length === 1 && keys[0] === 'type' && typeof schema.type === 'string';
}

function isSimpleObjectSchema(schema: SchemaObject): boolean {
  if (schema.type !== 'object') return false;
  if (!schema.properties || Object.keys(schema.properties).length > 10) return false;

  // Check if properties are simple enough for fast path
  // Now includes nested objects!
  return Object.values(schema.properties).every(propSchema => {
    // Allow simple types with constraints
    if (propSchema.type && propSchema.type !== 'object' && propSchema.type !== 'array') {
      return Object.keys(propSchema).length <= 4;
    }

    // Allow nested objects (recursive check with depth limit)
    if (propSchema.type === 'object' && propSchema.properties) {
      const nestedPropCount = Object.keys(propSchema.properties).length;
      // Allow reasonably sized nested objects
      return nestedPropCount <= 10;
    }

    // Allow nested arrays
    if (propSchema.type === 'array' && propSchema.items) {
      return true;
    }

    // Allow enums
    if (propSchema.enum) {
      return true;
    }

    return false;
  });
}

function isSimpleArraySchema(schema: SchemaObject): boolean {
  if (schema.type !== 'array') return false;
  if (!schema.items || Array.isArray(schema.items)) return false;
  const itemSchema = schema.items as SchemaObject;

  // Simple primitive item type
  if (!!itemSchema.type && typeof itemSchema.type === 'string' && Object.keys(itemSchema).length === 1) {
    return true;
  }

  // Array of simple objects (NEW!)
  if (itemSchema.type === 'object' && itemSchema.properties) {
    const propCount = Object.keys(itemSchema.properties).length;
    // Only handle reasonably sized objects
    if (propCount <= 10) {
      // Check all properties are simple types
      return Object.values(itemSchema.properties).every(propSchema => {
        return propSchema.type && typeof propSchema.type === 'string' && Object.keys(propSchema).length === 1;
      });
    }
  }

  return false;
}

function isSimpleStringSchema(schema: SchemaObject): boolean {
  if (schema.type !== 'string') return false;
  const keys = Object.keys(schema);
  // Only type and min/maxLength
  return keys.every(k => k === 'type' || k === 'minLength' || k === 'maxLength');
}

function isSimpleNumberSchema(schema: SchemaObject): boolean {
  if (schema.type !== 'number' && schema.type !== 'integer') return false;
  const keys = Object.keys(schema);
  // Only type and min/max
  return keys.every(k => k === 'type' || k === 'minimum' || k === 'maximum');
}

/**
 * Create ultra-fast type validator with minimal error tracking
 */
function createSimpleTypeValidator(type: string): ValidateFunction {
  let checkFn: (data: any) => boolean;

  switch (type) {
    case 'string':
      checkFn = (data: any) => typeof data === 'string';
      break;
    case 'number':
      checkFn = (data: any) => typeof data === 'number';
      break;
    case 'integer':
      checkFn = (data: any) => typeof data === 'number' && Number.isInteger(data);
      break;
    case 'boolean':
      checkFn = (data: any) => typeof data === 'boolean';
      break;
    case 'object':
      checkFn = (data: any) => typeof data === 'object' && data !== null && !Array.isArray(data);
      break;
    case 'array':
      checkFn = (data: any) => Array.isArray(data);
      break;
    case 'null':
      checkFn = (data: any) => data === null;
      break;
    default:
      checkFn = () => false;
  }

  const validator = ((data: any) => {
    const valid = checkFn(data);
    if (!valid) {
      validator.errors = [{
        keyword: 'type',
        instancePath: '',
        schemaPath: '#/type',
        params: { type },
        message: `must be ${type}`
      }];
    } else {
      validator.errors = null;
    }
    return valid;
  }) as ValidateFunction;

  validator.errors = null;
  return validator;
}

/**
 * Helper: Generate nested object validation checks recursively
 */
function generateNestedObjectChecks(baseVar: string, schema: SchemaObject, depth: number = 0): string[] {
  const checks: string[] = [];

  // Limit recursion depth to prevent stack overflow
  if (depth > 5 || !schema.properties) return checks;

  Object.entries(schema.properties).forEach(([nestedProp, nestedSchema]) => {
    const nestedVar = `${baseVar}['${nestedProp}']`;

    if (nestedSchema.type === 'string') {
      checks.push(`  if ('${nestedProp}' in ${baseVar} && typeof ${nestedVar} !== 'string') return false;`);
      if (nestedSchema.minLength) checks.push(`  if ('${nestedProp}' in ${baseVar} && ${nestedVar}.length < ${nestedSchema.minLength}) return false;`);
      if (nestedSchema.maxLength) checks.push(`  if ('${nestedProp}' in ${baseVar} && ${nestedVar}.length > ${nestedSchema.maxLength}) return false;`);
    } else if (nestedSchema.type === 'number') {
      checks.push(`  if ('${nestedProp}' in ${baseVar} && typeof ${nestedVar} !== 'number') return false;`);
      if (nestedSchema.minimum !== undefined) checks.push(`  if ('${nestedProp}' in ${baseVar} && ${nestedVar} < ${nestedSchema.minimum}) return false;`);
      if (nestedSchema.maximum !== undefined) checks.push(`  if ('${nestedProp}' in ${baseVar} && ${nestedVar} > ${nestedSchema.maximum}) return false;`);
    } else if (nestedSchema.type === 'integer') {
      checks.push(`  if ('${nestedProp}' in ${baseVar} && (typeof ${nestedVar} !== 'number' || (${nestedVar} | 0) !== ${nestedVar})) return false;`);
      if (nestedSchema.minimum !== undefined) checks.push(`  if ('${nestedProp}' in ${baseVar} && ${nestedVar} < ${nestedSchema.minimum}) return false;`);
      if (nestedSchema.maximum !== undefined) checks.push(`  if ('${nestedProp}' in ${baseVar} && ${nestedVar} > ${nestedSchema.maximum}) return false;`);
    } else if (nestedSchema.type === 'boolean') {
      checks.push(`  if ('${nestedProp}' in ${baseVar} && typeof ${nestedVar} !== 'boolean') return false;`);
    } else if (nestedSchema.type === 'object' && nestedSchema.properties) {
      // RECURSIVE MULTI-LEVEL NESTING!
      checks.push(`  if ('${nestedProp}' in ${baseVar}) {`);
      checks.push(`    if (typeof ${nestedVar} !== 'object' || ${nestedVar} === null || Array.isArray(${nestedVar})) return false;`);
      if (nestedSchema.required) {
        nestedSchema.required.forEach(req => {
          checks.push(`    if (!('${req}' in ${nestedVar})) return false;`);
        });
      }
      // RECURSE!
      const deeperChecks = generateNestedObjectChecks(nestedVar, nestedSchema, depth + 1);
      checks.push(...deeperChecks.map(c => '  ' + c)); // Add extra indent
      checks.push(`  }`);
    } else if (nestedSchema.type === 'array' && nestedSchema.items) {
      // Inline array validation
      checks.push(`  if ('${nestedProp}' in ${baseVar}) {`);
      checks.push(`    if (!Array.isArray(${nestedVar})) return false;`);
      if (nestedSchema.minItems) checks.push(`    if (${nestedVar}.length < ${nestedSchema.minItems}) return false;`);
      if (nestedSchema.maxItems) checks.push(`    if (${nestedVar}.length > ${nestedSchema.maxItems}) return false;`);
      const itemSchema = nestedSchema.items as SchemaObject;
      if (itemSchema.type === 'string') {
        checks.push(`    for (let i = 0; i < ${nestedVar}.length; i++) if (typeof ${nestedVar}[i] !== 'string') return false;`);
      } else if (itemSchema.type === 'number') {
        checks.push(`    for (let i = 0; i < ${nestedVar}.length; i++) if (typeof ${nestedVar}[i] !== 'number') return false;`);
      }
      if (nestedSchema.uniqueItems) {
        checks.push(`    for (let i = 0; i < ${nestedVar}.length; i++) for (let j = i+1; j < ${nestedVar}.length; j++) if (${nestedVar}[i] === ${nestedVar}[j]) return false;`);
      }
      checks.push(`  }`);
    }
  });

  return checks;
}

/**
 * Create ultra-fast object validator with inline property checks
 * Handles properties with simple constraints and MULTI-LEVEL NESTING
 */
function createSimpleObjectValidator(schema: SchemaObject): ValidateFunction {
  const props = schema.properties!;
  const required = schema.required || [];
  const propNames = Object.keys(props);

  // We CAN handle nested objects now - let's be aggressive!

  // Generate inline validation code with constraints
  const validationChecks = propNames.map(prop => {
    const propSchema = props[prop];
    const checks: string[] = [];

    // Skip if property doesn't exist and not required
    const propVar = `data['${prop}']`;
    checks.push(`if ('${prop}' in data) {`);

    // Type check with nested support
    if (propSchema.type === 'string') {
      checks.push(`  if (typeof ${propVar} !== 'string') return false;`);
      if (propSchema.minLength !== undefined) {
        checks.push(`  if (${propVar}.length < ${propSchema.minLength}) return false;`);
      }
      if (propSchema.maxLength !== undefined) {
        checks.push(`  if (${propVar}.length > ${propSchema.maxLength}) return false;`);
      }
    } else if (propSchema.type === 'number') {
      checks.push(`  if (typeof ${propVar} !== 'number') return false;`);
      if (propSchema.minimum !== undefined) {
        checks.push(`  if (${propVar} < ${propSchema.minimum}) return false;`);
      }
      if (propSchema.maximum !== undefined) {
        checks.push(`  if (${propVar} > ${propSchema.maximum}) return false;`);
      }
    } else if (propSchema.type === 'integer') {
      checks.push(`  if (typeof ${propVar} !== 'number' || (${propVar} | 0) !== ${propVar}) return false;`);
      if (propSchema.minimum !== undefined) {
        checks.push(`  if (${propVar} < ${propSchema.minimum}) return false;`);
      }
      if (propSchema.maximum !== undefined) {
        checks.push(`  if (${propVar} > ${propSchema.maximum}) return false;`);
      }
    } else if (propSchema.type === 'boolean') {
      checks.push(`  if (typeof ${propVar} !== 'boolean') return false;`);
    } else if (propSchema.type === 'object' && propSchema.properties) {
      // Nested object validation with MULTI-LEVEL INLINING!
      checks.push(`  if (typeof ${propVar} !== 'object' || ${propVar} === null || Array.isArray(${propVar})) return false;`);
      if (propSchema.required) {
        propSchema.required.forEach(req => {
          checks.push(`  if (!('${req}' in ${propVar})) return false;`);
        });
      }
      // Inline nested property checks with recursion
      checks.push(...generateNestedObjectChecks(propVar, propSchema));
    } else if (propSchema.enum) {
      // Enum check
      const enumVals = propSchema.enum.map(v => JSON.stringify(v)).join(', ');
      checks.push(`  if (![${enumVals}].includes(${propVar})) return false;`);
    }

    checks.push(`}`);
    return checks.join('\n    ');
  }).join('\n    ');

  // Generate complete validation function code
  const code = `
    if (typeof data !== 'object' || data === null || Array.isArray(data)) return false;
    ${required.map(req => `if (!('${req}' in data)) return false;`).join('\n    ')}
    ${validationChecks}
    return true;
  `;

  const fn = new Function('data', code);
  const validator = ((data: any) => {
    const valid = fn(data);
    validator.errors = valid ? null : [{ keyword: 'validation', instancePath: '', schemaPath: '#', params: {}, message: 'validation failed' }];
    return valid;
  }) as ValidateFunction;
  validator.errors = null;
  return validator;
}

/**
 * Create ultra-fast array validator with FULLY INLINED validation
 */
function createSimpleArrayValidator(schema: SchemaObject): ValidateFunction {
  const itemSchema = schema.items as SchemaObject;
  const minItems = schema.minItems;
  const maxItems = schema.maxItems;

  // Handle array of objects with FULL INLINING
  if (itemSchema.type === 'object' && itemSchema.properties) {
    const props = itemSchema.properties;
    const required = itemSchema.required || [];
    const propNames = Object.keys(props);

    // Generate fully inlined validation code
    const propChecks = propNames.map(prop => {
      const propSchema = props[prop];
      const checks: string[] = [];

      if (propSchema.type === 'string') {
        checks.push(`if (typeof data[i]['${prop}'] !== 'string') return false;`);
      } else if (propSchema.type === 'number') {
        checks.push(`if (typeof data[i]['${prop}'] !== 'number') return false;`);
      } else if (propSchema.type === 'integer') {
        checks.push(`if (typeof data[i]['${prop}'] !== 'number' || (data[i]['${prop}'] | 0) !== data[i]['${prop}']) return false;`);
      } else if (propSchema.type === 'boolean') {
        checks.push(`if (typeof data[i]['${prop}'] !== 'boolean') return false;`);
      }

      return checks.join('\n      ');
    }).join('\n      ');

    const code = `
      if (!Array.isArray(data)) return false;
      ${minItems !== undefined ? `if (data.length < ${minItems}) return false;` : ''}
      ${maxItems !== undefined ? `if (data.length > ${maxItems}) return false;` : ''}
      for (let i = 0; i < data.length; i++) {
        if (typeof data[i] !== 'object' || data[i] === null || Array.isArray(data[i])) return false;
        ${required.map(req => `if (!('${req}' in data[i])) return false;`).join('\n        ')}
        ${propChecks}
      }
      return true;
    `;

    const fn = new Function('data', code);
    const validator = ((data: any) => {
      const valid = fn(data);
      validator.errors = valid ? null : [{ keyword: 'array', instancePath: '', schemaPath: '#', params: {}, message: 'array validation failed' }];
      return valid;
    }) as ValidateFunction;
    validator.errors = null;
    return validator;
  }

  // Handle array of simple types
  const itemType = itemSchema.type as string;
  let typeCheck: string;

  switch (itemType) {
    case 'string':
      typeCheck = `typeof data[i] !== 'string'`;
      break;
    case 'number':
      typeCheck = `typeof data[i] !== 'number'`;
      break;
    case 'integer':
      typeCheck = `typeof data[i] !== 'number' || (data[i] | 0) !== data[i]`;
      break;
    case 'boolean':
      typeCheck = `typeof data[i] !== 'boolean'`;
      break;
    case 'object':
      typeCheck = `typeof data[i] !== 'object' || data[i] === null || Array.isArray(data[i])`;
      break;
    case 'array':
      typeCheck = `!Array.isArray(data[i])`;
      break;
    default:
      typeCheck = 'false';
  }

  const code = `
    if (!Array.isArray(data)) return false;
    ${minItems !== undefined ? `if (data.length < ${minItems}) return false;` : ''}
    ${maxItems !== undefined ? `if (data.length > ${maxItems}) return false;` : ''}
    for (let i = 0; i < data.length; i++) {
      if (${typeCheck}) return false;
    }
    return true;
  `;

  const fn = new Function('data', code);
  const validator = ((data: any) => {
    const valid = fn(data);
    validator.errors = valid ? null : [{ keyword: 'array', instancePath: '', schemaPath: '#', params: {}, message: 'array validation failed' }];
    return valid;
  }) as ValidateFunction;
  validator.errors = null;
  return validator;
}

/**
 * Create ultra-fast enum validator
 */
function createEnumValidator(enumValues: any[]): ValidateFunction {
  // For small enums, use direct comparison (fastest)
  if (enumValues.length <= 3 && enumValues.every(v => typeof v === 'string' || typeof v === 'number')) {
    const checks = enumValues.map(v => `data === ${JSON.stringify(v)}`).join(' || ');
    const code = `return ${checks};`;
    const fn = new Function('data', code);
    const validator = ((data: any) => fn(data)) as ValidateFunction;
    validator.errors = null;
    return validator;
  }

  // For larger enums, use Set (faster lookup)
  const enumSet = new Set(enumValues);
  const validator = ((data: any) => enumSet.has(data)) as ValidateFunction;
  validator.errors = null;
  return validator;
}

/**
 * Create ultra-fast string validator with length checks
 */
function createSimpleStringValidator(schema: SchemaObject): ValidateFunction {
  const min = schema.minLength;
  const max = schema.maxLength;

  if (min !== undefined && max !== undefined) {
    const validator = ((data: any) =>
      typeof data === 'string' && data.length >= min && data.length <= max
    ) as ValidateFunction;
    validator.errors = null;
    return validator;
  } else if (min !== undefined) {
    const validator = ((data: any) =>
      typeof data === 'string' && data.length >= min
    ) as ValidateFunction;
    validator.errors = null;
    return validator;
  } else if (max !== undefined) {
    const validator = ((data: any) =>
      typeof data === 'string' && data.length <= max
    ) as ValidateFunction;
    validator.errors = null;
    return validator;
  }

  return createSimpleTypeValidator('string');
}

/**
 * Create ultra-fast number validator with range checks
 */
function createSimpleNumberValidator(schema: SchemaObject): ValidateFunction {
  const isInteger = schema.type === 'integer';
  const min = schema.minimum;
  const max = schema.maximum;

  if (isInteger && min !== undefined && max !== undefined) {
    const validator = ((data: any) =>
      typeof data === 'number' && Number.isInteger(data) && data >= min && data <= max
    ) as ValidateFunction;
    validator.errors = null;
    return validator;
  } else if (isInteger) {
    const validator = ((data: any) =>
      typeof data === 'number' && Number.isInteger(data) &&
      (min === undefined || data >= min) && (max === undefined || data <= max)
    ) as ValidateFunction;
    validator.errors = null;
    return validator;
  } else if (min !== undefined && max !== undefined) {
    const validator = ((data: any) =>
      typeof data === 'number' && data >= min && data <= max
    ) as ValidateFunction;
    validator.errors = null;
    return validator;
  } else if (min !== undefined) {
    const validator = ((data: any) =>
      typeof data === 'number' && data >= min
    ) as ValidateFunction;
    validator.errors = null;
    return validator;
  } else if (max !== undefined) {
    const validator = ((data: any) =>
      typeof data === 'number' && data <= max
    ) as ValidateFunction;
    validator.errors = null;
    return validator;
  }

  return createSimpleTypeValidator(isInteger ? 'integer' : 'number');
}
