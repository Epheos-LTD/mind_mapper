# Contributing to MindMapper

Thank you for your interest in contributing to **MindMapper**! We welcome contributions from everyone.

---

## Code of Conduct

Please be respectful and constructive in all discussions, issues, and pull requests. We are committed to providing a welcoming and inclusive environment.

---

## How Can I Contribute?

- **Reporting Bugs**: Open an issue detailing steps to reproduce, expected vs actual behavior, and browser/OS information.
- **Suggesting Enhancements**: Submit feature requests with clear use cases.
- **Submitting Code**: Fix bugs or build new features through Pull Requests.

---

## Development Workflow

1. **Fork and Clone**:
   ```bash
   git clone https://github.com/your-username/mind_mapper.git
   cd mind_mapper
   ```

2. **Install Dependencies**:
   ```bash
   pnpm install
   ```

3. **Create a Feature Branch**:
   ```bash
   git checkout -b feature/my-new-feature
   ```

4. **Develop & Test**:
   Make your changes and verify they pass linting, type-checking, and tests:
   ```bash
   pnpm test:run
   pnpm typecheck
   pnpm lint
   ```

5. **Commit and Push**:
   Write clear commit messages following Conventional Commits (`feat: ...`, `fix: ...`, `docs: ...`):
   ```bash
   git commit -m "feat: add keyboard shortcut for color presets"
   git push origin feature/my-new-feature
   ```

6. **Open a Pull Request**: Submit your PR on GitHub describing your changes.

---

## Coding Standards

- **TypeScript Strictness**: Ensure all types are explicitly defined. Avoid `any`.
- **Formatting**: Run `pnpm format` before committing.
- **Simplicity & Performance**: Keep canvas rendering loops performant and free of unnecessary re-allocations.
