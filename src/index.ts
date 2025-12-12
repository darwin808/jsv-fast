/**
 * JSV Fast - High-performance JSON Schema Validator
 * Optimized drop-in replacement for AJV with 2x speed and memory gains
 */

import { Validator } from './core/validator';
import type { Options, SchemaObject, ValidateFunction } from './types';

export class JSV {
  private validator: Validator;

  constructor(options: Options = {}) {
    this.validator = new Validator(options);
  }

  /**
   * Compile a JSON schema into a validation function
   */
  compile(schema: SchemaObject): ValidateFunction {
    return this.validator.compile(schema);
  }

  /**
   * Validate data against a schema
   */
  validate(schema: SchemaObject | string, data: any): boolean {
    return this.validator.validate(schema, data);
  }

  /**
   * Add a schema to the validator instance
   */
  addSchema(schema: SchemaObject, key?: string): this {
    this.validator.addSchema(schema, key);
    return this;
  }

  /**
   * Get validation errors from the last validation
   */
  get errors() {
    return this.validator.errors;
  }

  /**
   * Add a custom format
   */
  addFormat(name: string, validator: (data: string) => boolean): this {
    this.validator.addFormat(name, validator);
    return this;
  }

  /**
   * Add a custom keyword
   */
  addKeyword(name: string, definition: any): this {
    this.validator.addKeyword(name, definition);
    return this;
  }

  /**
   * Remove a schema
   */
  removeSchema(schemaOrRef?: SchemaObject | string): this {
    this.validator.removeSchema(schemaOrRef);
    return this;
  }
}

// Default export
export default JSV;

// Re-export types
export * from './types';
