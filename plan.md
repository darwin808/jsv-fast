https://github.com/ajv-validator/ajv

we need to optimize this

i already made the optmize dependencies

"dependencies": {
"fast-deep-equal": "^3.1.3", <- fast-deep-equal-rs
"fast-uri": "^3.0.1", <- ultra-fast-uri
"json-schema-traverse": "^1.0.0", <- fast-schema-traverse
"require-from-string": "^2.0.2" <- load-module-string
},

at code level check for optimize speed and memory i want full drop in replacement for ajv

also i want gains 2x and memory
