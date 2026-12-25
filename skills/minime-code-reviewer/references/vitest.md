# Vitest slop profile

Apply these with the TypeScript/JavaScript profile.

- Tests left with `.only`, `.skip` or `.todo`; `describe.concurrent` or
  `test.concurrent` over shared mutable state.
- `expect(promise).resolves` or `.rejects` that is not awaited or returned, so
  the test body ends before the assertion settles; Vitest 5 fails such a test.
- `vi.mock` of the module under test, or assertions that only check a mock
  was called, without its arguments or the resulting state.
- Snapshot-only tests (`toMatchSnapshot`, `toMatchInlineSnapshot`) for new
  behavior, which record the current output instead of the expected one.
- Loose matchers where the value is known: `toThrow()` with no error class or
  message, `toBeTruthy`, `toBeDefined`.
- `vi.useFakeTimers`, `vi.stubGlobal` or `vi.stubEnv` without a matching
  restore, and spies left in place when the config does not restore mocks.
- Unit tests that use the real network or clock instead of a stub or fake.
