import JSV from '../src/index';

describe('JSV Fast - Basic Tests', () => {
  let jsv: JSV;

  beforeEach(() => {
    jsv = new JSV();
  });

  describe('Type validation', () => {
    test('should validate string type', () => {
      const schema = { type: 'string' };
      const validate = jsv.compile(schema);

      expect(validate('hello')).toBe(true);
      expect(validate(123)).toBe(false);
      expect(validate.errors).toBeTruthy();
    });

    test('should validate number type', () => {
      const schema = { type: 'number' };
      const validate = jsv.compile(schema);

      expect(validate(123)).toBe(true);
      expect(validate(123.45)).toBe(true);
      expect(validate('123')).toBe(false);
    });

    test('should validate integer type', () => {
      const schema = { type: 'integer' };
      const validate = jsv.compile(schema);

      expect(validate(123)).toBe(true);
      expect(validate(123.45)).toBe(false);
    });

    test('should validate boolean type', () => {
      const schema = { type: 'boolean' };
      const validate = jsv.compile(schema);

      expect(validate(true)).toBe(true);
      expect(validate(false)).toBe(true);
      expect(validate(1)).toBe(false);
    });

    test('should validate object type', () => {
      const schema = { type: 'object' };
      const validate = jsv.compile(schema);

      expect(validate({})).toBe(true);
      expect(validate({ a: 1 })).toBe(true);
      expect(validate([])).toBe(false);
      expect(validate(null)).toBe(false);
    });

    test('should validate array type', () => {
      const schema = { type: 'array' };
      const validate = jsv.compile(schema);

      expect(validate([])).toBe(true);
      expect(validate([1, 2, 3])).toBe(true);
      expect(validate({})).toBe(false);
    });

    test('should validate null type', () => {
      const schema = { type: 'null' };
      const validate = jsv.compile(schema);

      expect(validate(null)).toBe(true);
      expect(validate(undefined)).toBe(false);
      expect(validate(0)).toBe(false);
    });

    test('should validate multiple types', () => {
      const schema = { type: ['string', 'number'] };
      const validate = jsv.compile(schema);

      expect(validate('hello')).toBe(true);
      expect(validate(123)).toBe(true);
      expect(validate(true)).toBe(false);
    });
  });

  describe('String validation', () => {
    test('should validate minLength', () => {
      const schema = { type: 'string', minLength: 3 };
      const validate = jsv.compile(schema);

      expect(validate('abc')).toBe(true);
      expect(validate('abcd')).toBe(true);
      expect(validate('ab')).toBe(false);
    });

    test('should validate maxLength', () => {
      const schema = { type: 'string', maxLength: 5 };
      const validate = jsv.compile(schema);

      expect(validate('abc')).toBe(true);
      expect(validate('abcde')).toBe(true);
      expect(validate('abcdef')).toBe(false);
    });

    test('should validate pattern', () => {
      const schema = { type: 'string', pattern: '^[a-z]+$' };
      const validate = jsv.compile(schema);

      expect(validate('abc')).toBe(true);
      expect(validate('ABC')).toBe(false);
      expect(validate('abc123')).toBe(false);
    });
  });

  describe('Number validation', () => {
    test('should validate minimum', () => {
      const schema = { type: 'number', minimum: 0 };
      const validate = jsv.compile(schema);

      expect(validate(0)).toBe(true);
      expect(validate(10)).toBe(true);
      expect(validate(-1)).toBe(false);
    });

    test('should validate maximum', () => {
      const schema = { type: 'number', maximum: 100 };
      const validate = jsv.compile(schema);

      expect(validate(100)).toBe(true);
      expect(validate(50)).toBe(true);
      expect(validate(101)).toBe(false);
    });

    test('should validate exclusiveMinimum', () => {
      const schema = { type: 'number', exclusiveMinimum: 0 };
      const validate = jsv.compile(schema);

      expect(validate(1)).toBe(true);
      expect(validate(0)).toBe(false);
    });

    test('should validate exclusiveMaximum', () => {
      const schema = { type: 'number', exclusiveMaximum: 100 };
      const validate = jsv.compile(schema);

      expect(validate(99)).toBe(true);
      expect(validate(100)).toBe(false);
    });

    test('should validate multipleOf', () => {
      const schema = { type: 'number', multipleOf: 5 };
      const validate = jsv.compile(schema);

      expect(validate(10)).toBe(true);
      expect(validate(15)).toBe(true);
      expect(validate(7)).toBe(false);
    });
  });

  describe('Object validation', () => {
    test('should validate required properties', () => {
      const schema = {
        type: 'object',
        properties: {
          name: { type: 'string' },
          age: { type: 'number' }
        },
        required: ['name']
      };
      const validate = jsv.compile(schema);

      expect(validate({ name: 'John', age: 30 })).toBe(true);
      expect(validate({ name: 'John' })).toBe(true);
      expect(validate({ age: 30 })).toBe(false);
    });

    test('should validate nested properties', () => {
      const schema = {
        type: 'object',
        properties: {
          user: {
            type: 'object',
            properties: {
              name: { type: 'string' }
            },
            required: ['name']
          }
        }
      };
      const validate = jsv.compile(schema);

      expect(validate({ user: { name: 'John' } })).toBe(true);
      expect(validate({ user: {} })).toBe(false);
    });
  });

  describe('Array validation', () => {
    test('should validate array items', () => {
      const schema = {
        type: 'array',
        items: { type: 'number' }
      };
      const validate = jsv.compile(schema);

      expect(validate([1, 2, 3])).toBe(true);
      expect(validate([1, '2', 3])).toBe(false);
    });

    test('should validate minItems', () => {
      const schema = {
        type: 'array',
        minItems: 2
      };
      const validate = jsv.compile(schema);

      expect(validate([1, 2])).toBe(true);
      expect(validate([1])).toBe(false);
    });

    test('should validate maxItems', () => {
      const schema = {
        type: 'array',
        maxItems: 3
      };
      const validate = jsv.compile(schema);

      expect(validate([1, 2, 3])).toBe(true);
      expect(validate([1, 2, 3, 4])).toBe(false);
    });

    test('should validate uniqueItems', () => {
      const schema = {
        type: 'array',
        uniqueItems: true
      };
      const validate = jsv.compile(schema);

      expect(validate([1, 2, 3])).toBe(true);
      expect(validate([1, 2, 2])).toBe(false);
    });
  });

  describe('enum and const', () => {
    test('should validate enum', () => {
      const schema = {
        enum: ['red', 'green', 'blue']
      };
      const validate = jsv.compile(schema);

      expect(validate('red')).toBe(true);
      expect(validate('yellow')).toBe(false);
    });

    test('should validate const', () => {
      const schema = {
        const: 'constant'
      };
      const validate = jsv.compile(schema);

      expect(validate('constant')).toBe(true);
      expect(validate('other')).toBe(false);
    });
  });

  describe('Format validation', () => {
    test('should validate email format', () => {
      const schema = { type: 'string', format: 'email' };
      const validate = jsv.compile(schema);

      expect(validate('test@example.com')).toBe(true);
      expect(validate('not-an-email')).toBe(false);
    });

    test('should validate date-time format', () => {
      const schema = { type: 'string', format: 'date-time' };
      const validate = jsv.compile(schema);

      expect(validate('2023-01-01T00:00:00.000Z')).toBe(true);
      expect(validate('not-a-date')).toBe(false);
    });

    test('should validate uuid format', () => {
      const schema = { type: 'string', format: 'uuid' };
      const validate = jsv.compile(schema);

      expect(validate('550e8400-e29b-41d4-a716-446655440000')).toBe(true);
      expect(validate('not-a-uuid')).toBe(false);
    });
  });

  describe('Custom formats', () => {
    test('should support custom formats', () => {
      jsv.addFormat('custom', (str: string) => str.startsWith('CUSTOM-'));

      const schema = { type: 'string', format: 'custom' };
      const validate = jsv.compile(schema);

      expect(validate('CUSTOM-123')).toBe(true);
      expect(validate('OTHER-123')).toBe(false);
    });
  });

  describe('Error reporting', () => {
    test('should report validation errors', () => {
      const schema = { type: 'string' };
      const validate = jsv.compile(schema);

      validate(123);

      expect(validate.errors).toBeTruthy();
      expect(validate.errors![0].keyword).toBe('type');
    });
  });
});
