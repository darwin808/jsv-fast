/**
 * Core Validator class - optimized for performance
 */

import { compile as compileSchema } from '../compile';
import type {
  Options,
  SchemaObject,
  ValidateFunction,
  ValidationError,
  FormatValidator,
  KeywordDefinition
} from '../types';

export class Validator {
  private options: Options;
  private schemas: Map<string, SchemaObject>;
  private compiledSchemas: Map<string | SchemaObject, ValidateFunction>;
  private formats: Map<string, FormatValidator>;
  private keywords: Map<string, KeywordDefinition>;
  public errors: ValidationError[] | null;

  constructor(options: Options = {}) {
    this.options = {
      allErrors: false,
      verbose: false,
      strict: true,
      ...options
    };

    this.schemas = new Map();
    this.compiledSchemas = new Map();
    this.formats = new Map();
    this.keywords = new Map();
    this.errors = null;

    // Initialize default formats
    this.initializeDefaultFormats();

    // Load schemas from options
    if (options.schemas) {
      Object.entries(options.schemas).forEach(([key, schema]) => {
        this.addSchema(schema, key);
      });
    }

    // Load custom formats
    if (options.formats) {
      Object.entries(options.formats).forEach(([name, validator]) => {
        this.addFormat(name, validator);
      });
    }

    // Load custom keywords
    if (options.keywords) {
      Object.entries(options.keywords).forEach(([name, definition]) => {
        this.addKeyword(name, definition);
      });
    }
  }

  /**
   * Compile a schema into a validation function
   * Uses caching for performance
   */
  compile(schema: SchemaObject): ValidateFunction {
    // Check cache first
    const cached = this.compiledSchemas.get(schema);
    if (cached) {
      return cached;
    }

    // Compile the schema
    const validateFn = compileSchema(schema, {
      schema,
      schemaPath: '#',
      rootSchema: schema,
      baseId: schema.$id || '',
      formats: this.formats,
      keywords: this.keywords,
      refs: this.schemas
    });

    // Cache the compiled function
    this.compiledSchemas.set(schema, validateFn);

    return validateFn;
  }

  /**
   * Validate data against a schema
   */
  validate(schema: SchemaObject | string, data: any): boolean {
    let schemaObj: SchemaObject;

    if (typeof schema === 'string') {
      const cached = this.schemas.get(schema);
      if (!cached) {
        throw new Error(`Schema not found: ${schema}`);
      }
      schemaObj = cached;
    } else {
      schemaObj = schema;
    }

    const validateFn = this.compile(schemaObj);
    const valid = validateFn(data);

    this.errors = validateFn.errors || null;

    return valid;
  }

  /**
   * Add a schema to the validator
   */
  addSchema(schema: SchemaObject, key?: string): void {
    const schemaKey = key || schema.$id;
    if (!schemaKey) {
      throw new Error('Schema must have an $id or a key must be provided');
    }
    this.schemas.set(schemaKey, schema);
  }

  /**
   * Remove a schema
   */
  removeSchema(schemaOrRef?: SchemaObject | string): void {
    if (!schemaOrRef) {
      this.schemas.clear();
      this.compiledSchemas.clear();
      return;
    }

    if (typeof schemaOrRef === 'string') {
      this.schemas.delete(schemaOrRef);
    } else {
      const key = schemaOrRef.$id;
      if (key) {
        this.schemas.delete(key);
      }
      this.compiledSchemas.delete(schemaOrRef);
    }
  }

  /**
   * Add a custom format
   */
  addFormat(name: string, validator: FormatValidator): void {
    this.formats.set(name, validator);
  }

  /**
   * Add a custom keyword
   */
  addKeyword(name: string, definition: KeywordDefinition): void {
    this.keywords.set(name, definition);
  }

  /**
   * Initialize default format validators
   * Optimized implementations
   */
  private initializeDefaultFormats(): void {
    // Date-time format (ISO 8601)
    this.formats.set('date-time', (str: string): boolean => {
      const date = new Date(str);
      return !isNaN(date.getTime()) && str === date.toISOString();
    });

    // Date format (YYYY-MM-DD)
    this.formats.set('date', (str: string): boolean => {
      return /^\d{4}-\d{2}-\d{2}$/.test(str);
    });

    // Time format (HH:MM:SS)
    this.formats.set('time', (str: string): boolean => {
      return /^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})?$/.test(str);
    });

    // Email format (simple regex)
    this.formats.set('email', (str: string): boolean => {
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str);
    });

    // URI format
    this.formats.set('uri', (str: string): boolean => {
      try {
        new URL(str);
        return true;
      } catch {
        return false;
      }
    });

    // IPv4 format
    this.formats.set('ipv4', (str: string): boolean => {
      const parts = str.split('.');
      if (parts.length !== 4) return false;
      return parts.every(part => {
        const num = parseInt(part, 10);
        return num >= 0 && num <= 255 && String(num) === part;
      });
    });

    // IPv6 format (simplified)
    this.formats.set('ipv6', (str: string): boolean => {
      return /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|::)$/.test(str);
    });

    // UUID format
    this.formats.set('uuid', (str: string): boolean => {
      return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);
    });
  }
}
