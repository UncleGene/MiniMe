# TypeScript/JavaScript slop profile

Apply these in addition to the generic slop checks.

- Promises left floating: a missing `await`, an `async` callback passed to
  `forEach` or `map` without `Promise.all`, and `.catch(() => {})` or an empty
  `catch` that turns a failure into a default value.
- `||` or a truthiness check where `0`, `""` or `false` is a valid value;
  `==` with operands of different types; `parseInt` without a radix or a
  `Number(...)` result used without a `NaN` check.
- Type escapes added to pass checks: `any`, `as` casts through `unknown` or
  `any`, non-null `!`, `@ts-ignore`, `@ts-expect-error` or `eslint-disable`
  with no reason. Treat these like weakened tests.
- Imports of packages missing from `package.json`; Node or browser APIs, or
  options on them, that do not exist at the declared `engines` or target;
  `require` in an ES module package or `import` in a CommonJS one.
- Tests left with `.only` or `.skip`, assertions on promises that are not
  awaited or returned, tests that mock the unit under test, and tests that
  depend on the real network, clock or test order.
- `child_process.exec` or `execSync` with interpolated input, `eval` or
  `new Function`, `innerHTML` with unescaped input, and paths built from
  input without a containment check.
- Shared state or arguments mutated where a copy was expected; a shallow
  spread copy treated as deep.
- Reimplemented built-ins (`structuredClone`, `Array.prototype` methods,
  `node:path`, `node:fs/promises`) or helpers the project already has.
- Leftover `console.log` debugging, and secrets or tokens in logs or error
  messages.
