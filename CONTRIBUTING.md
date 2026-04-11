# Contributing to Nela

Thank you for your interest in contributing to Nela! This document provides guidelines
and information for contributors.

## Getting Started

1. Fork the repository
2. Clone your fork: `git clone https://github.com/YOUR_USERNAME/nela.git`
3. Install dependencies: `pnpm install`
4. Build: `pnpm build`
5. Run tests: `pnpm test`

## Development Workflow

1. Create a feature branch: `git checkout -b feature/your-feature`
2. Make your changes
3. Ensure tests pass: `pnpm test`
4. Ensure code is formatted: `pnpm format`
5. Commit with a descriptive message
6. Push to your fork and create a Pull Request

## Code Standards

### TypeScript
- **Strict mode** — No `any` type. Use `unknown` with type narrowing.
- **JSDoc** — All exported functions and classes must have JSDoc comments.
- **async/await** — No raw `.then()` chains.
- **Zod** — All external input must be validated with zod schemas.

### Project Structure
- Each package has its own `package.json`, `tsconfig.json`, and `README.md`
- Each package must have at least one vitest test
- No hardcoded secrets — use `.env` files

### Commit Messages

Use conventional commits:
```
feat(core): add new message type for heartbeat
fix(memory): handle null vectors in query
docs(readme): update quickstart guide
test(orchestrator): add decompose unit tests
```

## Reporting Issues

- Use GitHub Issues
- Include reproduction steps
- Include error messages and logs
- Specify your Node.js and OS version

## Code of Conduct

Please read and follow our [Code of Conduct](CODE_OF_CONDUCT.md).
