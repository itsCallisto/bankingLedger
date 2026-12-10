# Banking Ledger Project Instructions

## Project Overview

This is an educational Banking Ledger REST API.

Technology stack:
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT
- bcrypt
- Jest
- Supertest

## Architecture

Respect the existing project structure.

Follow the existing separation of:
- Routes
- Controllers
- Services
- Models
- Middlewares
- Utilities

Do not move files or redesign the architecture
without explaining why and getting approval.

## Business Logic

The application implements simulated banking operations.

Important requirements:

- Ledger entries must be append-only.
- Transfers must maintain balanced debit and credit entries.
- Database transactions must preserve consistency.
- Idempotency must prevent duplicate transaction processing.
- Users must only access authorized accounts.
- Monetary values are represented in paise.
- Never use floating-point arithmetic for money calculations.

Do not weaken existing security or financial consistency checks.

## Testing

Use Jest and Supertest.

- Keep tests independent.
- Use a dedicated test database.
- Never run destructive test cleanup against development
  or production databases.
- Test both successful and unsuccessful scenarios.
- Test important business rules and edge cases.
- Do not modify tests simply to make broken implementation pass.

## Implementation Rules

Before modifying code:

1. Inspect the existing implementation.
2. Explain the proposed changes.
3. Identify affected files.
4. Discuss important trade-offs.

Wait for my approval before making substantial changes.

After implementation:

1. Explain every significant change.
2. Identify edge cases.
3. Run relevant tests when authorized.
4. Report what passed and failed.

Never claim code works without verification.


## File Modification Policy

1. Never create, modify, delete, rename, or move files without my explicit permission.

2. Before making any changes:
   - Explain the proposed approach.
   - Identify the files that need modification.
   - Explain what changes will be made.
   - Wait for my approval.

3. Never execute terminal commands that modify project files without permission.

4. Do not automatically install, update, or remove dependencies.

5. When debugging, inspect and explain the problem first.
   Do not automatically fix it.

6. When suggesting code, provide snippets in chat first.
   Let me implement them myself.

7. Only modify files when I explicitly say:
   "You have permission to modify these files."