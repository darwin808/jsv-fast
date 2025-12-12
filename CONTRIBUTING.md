# Contributing to JSV Fast

Thank you for your interest in contributing to JSV Fast! We're excited to have you here.

## 🚀 Quick Start

1. **Fork the repository**
2. **Clone your fork:**
   ```bash
   git clone https://github.com/YOUR_USERNAME/jsv-fast.git
   cd jsv-fast
   ```

3. **Install dependencies:**
   ```bash
   npm install
   ```

4. **Make your changes**

5. **Run tests:**
   ```bash
   npm test
   npm run bench
   ```

6. **Submit a pull request**

## 🎯 Areas We Need Help

### High Priority
- **$ref resolution and inlining** - Implement and optimize `$ref` support
- **anyOf/oneOf/not optimization** - Create fast paths for these combinators
- **More test coverage** - Add tests for edge cases
- **Documentation improvements** - Help others understand the codebase

### Medium Priority
- **Additional format validators** - Add more built-in formats
- **Performance improvements** - Find new optimization opportunities
- **JSON Schema Draft compliance** - Work towards full spec compliance

### Low Priority
- **Examples and tutorials** - Show real-world use cases
- **Benchmarks** - Add more comprehensive benchmarks

## 💡 Optimization Ideas

Have an idea to make JSV Fast even faster? We'd love to hear it!

When proposing optimizations:
1. **Benchmark first** - Show the performance improvement
2. **Explain the approach** - Help us understand the optimization
3. **Check correctness** - Ensure all tests still pass

## 📝 Code Style

- Use TypeScript
- Follow existing code patterns
- Add comments for complex optimizations
- Keep functions focused and small

## 🧪 Testing

All new features should include tests:

```bash
npm test
```

Performance changes should include benchmarks:

```bash
npm run bench
```

## 🤝 Pull Request Process

1. Update tests for your changes
2. Run `npm test` and `npm run bench`
3. Update README.md if needed
4. Describe your changes clearly in the PR

## 💬 Questions?

Open an issue or reach out to [@darwin808](https://github.com/darwin808)

---

**Thank you for making JSV Fast better!** ⚡
