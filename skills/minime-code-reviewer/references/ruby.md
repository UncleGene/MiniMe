# Ruby slop profile

Apply these in addition to the generic slop checks.

- `rescue => e` or `rescue StandardError` that returns `nil`, `{}` or a
  default, `rescue nil` modifiers, and `rescue Exception`.
- Coercions that hide bad input: `to_i`, `to_f` or `to_sym` on external data
  where `Integer(...)`, `Float(...)` or a whitelist would reject it.
- Gems missing from the `Gemfile`; core or stdlib methods, or keyword
  options on them, that do not exist at the declared Ruby version.
- Tests left with `skip`, `assert_raises(StandardError)` or a bare
  `assert` that would pass without the change, stubs of the unit under test,
  and tests that depend on the real network, clock or test order.
- `system`, backticks or `Kernel#open` with interpolated input, `eval`,
  `send` or `constantize` on input, `YAML.load`/`unsafe_load` or
  `Marshal.load` on untrusted data, and paths built from input without a
  containment check.
- Core classes reopened or monkey-patched; `method_missing` without
  `respond_to_missing?`.
- Shared state mutated where a copy was expected: constants, default hashes
  built with `Hash.new([])`, or arguments changed in place.
- Reimplemented stdlib or `Enumerable` methods, or helpers the project
  already has.
- Leftover `puts`, `p`, `pp`, `binding.irb` or `debugger`, and secrets or
  tokens in logs or error messages.
