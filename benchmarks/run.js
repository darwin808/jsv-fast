/**
 * Benchmark suite to compare JSV Fast vs AJV
 * Measures both speed and memory usage
 */

const Benchmark = require('benchmark');
const Ajv = require('ajv').default;
const { JSV } = require('../dist/index.js');

// Test schemas
const schemas = {
  simple: {
    type: 'object',
    properties: {
      name: { type: 'string' },
      age: { type: 'number', minimum: 0, maximum: 150 }
    },
    required: ['name', 'age']
  },

  complex: {
    type: 'object',
    properties: {
      id: { type: 'string', format: 'uuid' },
      email: { type: 'string', format: 'email' },
      profile: {
        type: 'object',
        properties: {
          firstName: { type: 'string', minLength: 1, maxLength: 50 },
          lastName: { type: 'string', minLength: 1, maxLength: 50 },
          age: { type: 'integer', minimum: 0, maximum: 150 },
          tags: {
            type: 'array',
            items: { type: 'string' },
            minItems: 1,
            maxItems: 10,
            uniqueItems: true
          }
        },
        required: ['firstName', 'lastName']
      },
      settings: {
        type: 'object',
        properties: {
          notifications: { type: 'boolean' },
          theme: { enum: ['light', 'dark', 'auto'] }
        }
      }
    },
    required: ['id', 'email', 'profile']
  },

  array: {
    type: 'array',
    items: {
      type: 'object',
      properties: {
        id: { type: 'number' },
        value: { type: 'string' }
      },
      required: ['id', 'value']
    },
    minItems: 1,
    maxItems: 100
  },

  nested: {
    type: 'object',
    properties: {
      level1: {
        type: 'object',
        properties: {
          level2: {
            type: 'object',
            properties: {
              level3: {
                type: 'object',
                properties: {
                  value: { type: 'string' }
                }
              }
            }
          }
        }
      }
    }
  }
};

// Test data
const testData = {
  simple: {
    name: 'John Doe',
    age: 30
  },

  complex: {
    id: '550e8400-e29b-41d4-a716-446655440000',
    email: 'john@example.com',
    profile: {
      firstName: 'John',
      lastName: 'Doe',
      age: 30,
      tags: ['developer', 'typescript', 'nodejs']
    },
    settings: {
      notifications: true,
      theme: 'dark'
    }
  },

  array: Array.from({ length: 50 }, (_, i) => ({
    id: i,
    value: `Item ${i}`
  })),

  nested: {
    level1: {
      level2: {
        level3: {
          value: 'deep value'
        }
      }
    }
  }
};

// Invalid data for error handling benchmarks
const invalidData = {
  simple: {
    name: 'John Doe',
    age: 'thirty' // should be number
  },

  complex: {
    id: 'invalid-uuid',
    email: 'not-an-email',
    profile: {
      firstName: 'J',
      // missing lastName
      age: 200, // exceeds maximum
      tags: []
    }
  }
};

console.log('JSV Fast vs AJV Benchmark Suite');
console.log('='.repeat(80));
console.log('');

// Initialize validators
const ajv = new Ajv({
  strict: false,
  validateFormats: false
});
const jsv = new JSV();

// Compile all schemas
const ajvValidators = {};
const jsvValidators = {};

Object.keys(schemas).forEach(name => {
  ajvValidators[name] = ajv.compile(schemas[name]);
  jsvValidators[name] = jsv.compile(schemas[name]);
});

// Memory usage helper
function getMemoryUsage() {
  if (global.gc) {
    global.gc();
  }
  return process.memoryUsage();
}

// Run benchmarks for each schema
Object.keys(schemas).forEach(schemaName => {
  console.log(`\nBenchmark: ${schemaName} schema`);
  console.log('-'.repeat(80));

  const suite = new Benchmark.Suite();

  suite
    .add('AJV (valid data)', function() {
      ajvValidators[schemaName](testData[schemaName]);
    })
    .add('JSV Fast (valid data)', function() {
      jsvValidators[schemaName](testData[schemaName]);
    })
    .on('cycle', function(event) {
      console.log(String(event.target));
    })
    .on('complete', function() {
      const ajvSpeed = this[0].hz;
      const jsvSpeed = this[1].hz;
      const speedup = (jsvSpeed / ajvSpeed).toFixed(2);

      console.log('');
      console.log(`Fastest is ${this.filter('fastest').map('name')}`);
      console.log(`JSV Fast is ${speedup}x ${speedup > 1 ? 'faster' : 'slower'} than AJV`);

      if (speedup >= 2.0) {
        console.log('✓ Target of 2x speedup ACHIEVED!');
      } else if (speedup >= 1.5) {
        console.log('~ Close to 2x target (1.5x-2x)');
      } else if (speedup > 1.0) {
        console.log('⚠ Faster than AJV but below 2x target');
      } else {
        console.log('✗ Slower than AJV - needs optimization');
      }
    })
    .run({ async: false });
});

// Memory usage comparison
console.log('\n\nMemory Usage Comparison');
console.log('='.repeat(80));

Object.keys(schemas).forEach(schemaName => {
  console.log(`\nSchema: ${schemaName}`);

  // Measure AJV memory
  const ajvMemBefore = getMemoryUsage();
  for (let i = 0; i < 10000; i++) {
    ajvValidators[schemaName](testData[schemaName]);
  }
  const ajvMemAfter = getMemoryUsage();
  const ajvMemDelta = ajvMemAfter.heapUsed - ajvMemBefore.heapUsed;

  // Measure JSV memory
  const jsvMemBefore = getMemoryUsage();
  for (let i = 0; i < 10000; i++) {
    jsvValidators[schemaName](testData[schemaName]);
  }
  const jsvMemAfter = getMemoryUsage();
  const jsvMemDelta = jsvMemAfter.heapUsed - jsvMemBefore.heapUsed;

  console.log(`  AJV memory delta:      ${(ajvMemDelta / 1024 / 1024).toFixed(2)} MB`);
  console.log(`  JSV Fast memory delta: ${(jsvMemDelta / 1024 / 1024).toFixed(2)} MB`);

  if (jsvMemDelta < ajvMemDelta) {
    const improvement = ((ajvMemDelta - jsvMemDelta) / ajvMemDelta * 100).toFixed(1);
    console.log(`  ✓ JSV Fast uses ${improvement}% less memory`);
  } else {
    const overhead = ((jsvMemDelta - ajvMemDelta) / ajvMemDelta * 100).toFixed(1);
    console.log(`  ✗ JSV Fast uses ${overhead}% more memory`);
  }
});

console.log('\n' + '='.repeat(80));
console.log('Benchmark complete!');
console.log('\nNote: Run with --expose-gc flag for accurate memory measurements:');
console.log('  node --expose-gc benchmarks/run.js');
