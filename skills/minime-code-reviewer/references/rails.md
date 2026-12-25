# Rails slop profile

Apply these with the Ruby profile; the view checks also apply to ERB
templates.

- SQL built by interpolation in `where`, `order`, `pluck`, `find_by_sql` or
  `execute`; `params.permit!` or attributes assigned from unfiltered params.
- Views that mark input as safe: `raw`, `html_safe` or `<%==` on user data;
  `render inline:` with input; `redirect_to` a URL taken from params.
- Queries inside loops or views (N+1) where `includes` or a single query
  would do; logic or queries in templates that belong in the model or
  controller.
- Validations bypassed: `update_column`, `update_attribute`,
  `save(validate: false)`, `insert_all` or `update_all` where the model
  rules must hold; a uniqueness validation with no unique index.
- `find_by` results used without a `nil` check where `find` would raise;
  `rescue` in controllers that hides a failure behind a success response.
- Migrations that edit an applied migration, cannot be reversed without a
  `down`, or change data and schema in one step without a reason.
- Tests that check only the response status, call the real network, or
  sleep instead of waiting for a condition.
