/**
 * Core type definitions for JSV Fast JSON Schema Validator
 */

export type SchemaObject = {
  $schema?: string;
  $id?: string;
  $ref?: string;
  type?: JSONType | JSONType[] | string | string[];
  properties?: { [key: string]: SchemaObject };
  required?: string[];
  items?: SchemaObject | SchemaObject[];
  additionalProperties?: boolean | SchemaObject;
  enum?: any[];
  const?: any;
  allOf?: SchemaObject[];
  anyOf?: SchemaObject[];
  oneOf?: SchemaObject[];
  not?: SchemaObject;
  if?: SchemaObject;
  then?: SchemaObject;
  else?: SchemaObject;

  // Validation keywords
  minimum?: number;
  maximum?: number;
  exclusiveMinimum?: number;
  exclusiveMaximum?: number;
  multipleOf?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  format?: string;
  minItems?: number;
  maxItems?: number;
  uniqueItems?: boolean;
  minProperties?: number;
  maxProperties?: number;

  // Custom extensions
  [key: string]: any;
};

export type JSONType = 'string' | 'number' | 'integer' | 'boolean' | 'object' | 'array' | 'null';

export interface ValidationError {
  keyword: string;
  instancePath: string;
  schemaPath: string;
  params: Record<string, any>;
  message?: string;
}

export interface ValidateFunction {
  (data: any): boolean;
  errors?: ValidationError[] | null;
  schema?: SchemaObject;
}

export interface Options {
  allErrors?: boolean;
  verbose?: boolean;
  formats?: { [key: string]: FormatValidator };
  keywords?: { [key: string]: KeywordDefinition };
  schemas?: { [key: string]: SchemaObject };
  strict?: boolean;
  coerceTypes?: boolean;
  useDefaults?: boolean;
  removeAdditional?: boolean | 'all' | 'failing';

  // Performance options
  code?: {
    optimize?: boolean;
    es5?: boolean;
  };
}

export type FormatValidator = (data: string) => boolean;

export interface KeywordDefinition {
  type?: JSONType | JSONType[];
  validate?: (
    schema: any,
    data: any,
    parentSchema?: SchemaObject,
    dataPath?: string,
    parentData?: any,
    parentDataProperty?: string | number
  ) => boolean | Promise<boolean>;
  compile?: (schema: any, parentSchema: SchemaObject) => ValidateFunction;
  macro?: (schema: any, parentSchema: SchemaObject) => SchemaObject;
  metaSchema?: SchemaObject;
  modifying?: boolean;
  valid?: boolean;
  errors?: boolean | 'full';
}

export interface CompilationContext {
  schema: SchemaObject;
  schemaPath: string;
  rootSchema: SchemaObject;
  baseId: string;
  formats: Map<string, FormatValidator>;
  keywords: Map<string, KeywordDefinition>;
  refs: Map<string, SchemaObject>;
}
