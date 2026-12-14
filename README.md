# @good-ground-collective/preflight

ESLint plugin enforcing the coding charter — nit-level review feedback, caught before the PR.

Flat-config only (ESLint 9+). No rule needs type-aware setup (`parserOptions.project`). Every rule in `go-no-go` and `recommended` is a pure AST check; the opt-in `layout` rules also read the filesystem.

## Install

The package is published to **GitHub Packages**, which requires auth to install even though it's public. See [Registry auth](#registry-auth) below to set that up first, then:

```sh
npm i -D @good-ground-collective/preflight \
  eslint \
  @typescript-eslint/eslint-plugin @typescript-eslint/parser \
  eslint-plugin-unicorn eslint-plugin-import-x \
  @eslint-community/eslint-plugin-eslint-comments \
  typescript
```

The extra packages are peer dependencies the shared configs wire in. (`eslint-plugin-import-x` and `@eslint-community/eslint-plugin-eslint-comments` are only used by the `recommended` config — skip them if you only use `go-no-go`.)

## Quickstart

The plugin ships four ready-made flat configs, all arrays you spread into your config:

| Config | What it is |
| --- | --- |
| `go-no-go` | The blocking gate. Every rule is an `error` and the set is kept free of false-positive-prone rules — safe to fail a build on. |
| `recommended` | A superset of `go-no-go` plus the fuzzier, nice-to-have rules. |
| `layout` | Opt-in folder-layout rules that read the filesystem and need per-repo options. Not part of the other two. See [Layout rules](#layout-rules). |

### New config (only these rules)

Create `eslint.config.js` (or `.ts`) with nothing but the shared config:

```js
import preflight from '@good-ground-collective/preflight';

export default [
  ...preflight.configs.recommended, // or: preflight.configs['go-no-go']
];
```

That's it — the config already scopes itself to `**/*.ts` / `**/*.tsx`, registers the plugin, and sets the TypeScript parser.

### Existing config

Spread a shared config into your array. Put it after your own blocks so its rules win where they overlap:

```js
import preflight from '@good-ground-collective/preflight';

export default [
  // ...your existing config...
  ...preflight.configs.recommended,
];
```

Prefer to cherry-pick? Register the plugin and enable only the rules you want:

```js
import preflight from '@good-ground-collective/preflight';

export default [
  // ...your existing config...
  {
    files: ['**/*.ts', '**/*.tsx'],
    plugins: { preflight },
    rules: {
      'preflight/no-throw-helpers': 'error',
      'preflight/no-planning-identifiers': 'error',
    },
  },
];
```

## Rules

Every rule is prefixed `preflight/` and needs no type information. All are pure AST checks except `no-upward-imports`, which reads the nearest `package.json` to find the package root, and the four [layout rules](#layout-rules), which read the filesystem. The **Set** column tells you where each rule lives:

- **go-no-go** — in the blocking `go-no-go` gate, and therefore also in `recommended`.
- **recommended** — added by `recommended` only; heuristic or fuzzier, so it's kept out of the blocking gate.
- **layout** — in the opt-in `layout` config only; reads the filesystem.

| Rule | Set | What it does |
| --- | --- | --- |
| [`error-class-sets-name`](#error-class-sets-name) | go-no-go | `Error` subclasses must set `name`. |
| [`no-loose-functions`](#no-loose-functions) | go-no-go | No module-level functions. |
| [`no-paragraph-comments`](#no-paragraph-comments) | go-no-go | No narrative comment blocks. |
| [`no-planning-identifiers`](#no-planning-identifiers) | go-no-go | No planning-system IDs in comments/strings. |
| [`no-switch-with-nested-if`](#no-switch-with-nested-if) | go-no-go | No `if` nested directly inside a `switch` case. |
| [`no-throw-helpers`](#no-throw-helpers) | go-no-go | No functions whose whole body is a `throw`. |
| [`constructor-single-props`](#constructor-single-props) | recommended | Constructors take a single props object. |
| [`service-shape`](#service-shape) | recommended | Services follow interface → class → singleton. |
| [`no-comments`](#no-comments) | recommended | No comments except doc comments on declarations and tool directives. |
| [`no-chained-type-assertions`](docs/rules/no-chained-type-assertions.md) | go-no-go | No `x as unknown as T` assertion chains. |
| [`no-conditional-empty-object-spread`](docs/rules/no-conditional-empty-object-spread.md) | go-no-go | No `...(cond ? { a } : {})` to omit fields. |
| [`no-known-value-widening`](docs/rules/no-known-value-widening.md) | recommended | No annotating a known value with a broader type. |
| [`no-module-mocking`](docs/rules/no-module-mocking.md) | go-no-go | No `vi.mock` / `jest.mock`. |
| [`no-object-parameters`](docs/rules/no-object-parameters.md) | recommended | No `object` as a parameter type. |
| [`no-reflect-apply`](docs/rules/no-reflect-apply.md) | go-no-go | No `Reflect.apply`. |
| [`no-reflect-get`](docs/rules/no-reflect-get.md) | go-no-go | No `Reflect.get`. |
| [`no-runtime-typeof`](docs/rules/no-runtime-typeof.md) | recommended | No runtime `typeof` checks. |
| [`no-shape-in-symbol-names`](docs/rules/no-shape-in-symbol-names.md) | recommended | No structural terms in symbol names. |
| [`no-unknown-parameters`](docs/rules/no-unknown-parameters.md) | recommended | No `unknown` parameters except `cause`. |
| [`no-unknown-returns`](docs/rules/no-unknown-returns.md) | recommended | No `unknown` / `Promise<unknown>` return contracts. |
| [`no-unknown-type-aliases`](docs/rules/no-unknown-type-aliases.md) | go-no-go | No named aliases for `unknown`. |
| [`no-unsafe-dictionary-type`](docs/rules/no-unsafe-dictionary-type.md) | recommended | No dictionaries with an escape-hatch value type. |
| [`no-widen-then-assert`](docs/rules/no-widen-then-assert.md) | recommended | No widening a known value then asserting it back. |
| [`require-safety-comment-for-type-assertion`](docs/rules/require-safety-comment-for-type-assertion.md) | recommended | Every assertion needs a comment starting `SAFETY:`. |
| [`no-service-constructor-imports`](docs/rules/no-service-constructor-imports.md) | recommended | No project-local `make<Capability>` imports in runtime code. |
| [`no-upward-imports`](docs/rules/no-upward-imports.md) | go-no-go | No relative import that leaves the package root. |
| [`no-parent-relative-imports`](docs/rules/no-parent-relative-imports.md) | recommended | No `../`. Import across folders through a `#alias/` subpath. |
| [`no-ecmascript-private`](docs/rules/no-ecmascript-private.md) | go-no-go | TypeScript `private`, never `#field`. |
| [`filename-matches-export`](docs/rules/filename-matches-export.md) | recommended | A file's exported class is named for the file. |
| [`no-schema-field-comments`](docs/rules/no-schema-field-comments.md) | go-no-go | No comments on `z.object` fields. Use `.describe()` / `.meta()`. |
| [`no-env-outside-config`](docs/rules/no-env-outside-config.md) | recommended | `process.env` is read only in config files. |
| [`module-layout`](docs/rules/module-layout.md) | layout | Folders follow module → role → concept. Configurable. |
| [`test-location`](docs/rules/test-location.md) | layout | Tests sit in a `__tests__/` beside the code. No repo-level test tree. |
| [`test-file-naming`](docs/rules/test-file-naming.md) | layout | `<source>.test.ts` / `<name>.integration.test.ts`; no `.spec`. |
| [`max-directory-entries`](docs/rules/max-directory-entries.md) | layout | A folder holding more than N source files has to be split. |

### Anti-slop rules

These sixteen rules are ported from [dmmulroy/anti-slop](https://github.com/dmmulroy/anti-slop) (MIT), an oxlint plugin that rejects low-evidence TypeScript — the reflexively defensive patterns that show up in generated code. Each has its own page under [`docs/rules/`](docs/rules).

They are split across the two existing sets by the same test everything else uses: does it decide on syntax alone?

**In `go-no-go`** — mechanical, no heuristic that can misfire: `no-chained-type-assertions`, `no-conditional-empty-object-spread`, `no-module-mocking`, `no-reflect-apply`, `no-reflect-get`, `no-unknown-type-aliases`.

**In `recommended` only** — broad by design, or resolving types heuristically without a type checker, so each can flag code that is genuinely fine. `no-runtime-typeof` bans every `typeof` outside a declared type guard; `no-object-parameters` bans `object` as a parameter type; `no-unknown-parameters` / `no-unknown-returns` ban `unknown` at boundaries; `no-shape-in-symbol-names` matches by substring, so `isParagraphShaped` reports; `require-safety-comment-for-type-assertion` demands a note on every assertion; `no-known-value-widening`, `no-widen-then-assert` and `no-unsafe-dictionary-type` resolve aliases and local flow by hand. `no-service-constructor-imports` also sits here because it presumes an [Effect](https://effect.website) service architecture — outside one, it flags any project-local `make<Capability>` import.

Expect a migration when you adopt `recommended`. Preflight's own source does not yet satisfy all of them: [`eslint.config.ts`](eslint.config.ts) turns five off for `src/**`, each with its reason. Turning an individual rule off is the same shape:

```js
import preflight from '@good-ground-collective/preflight';

export default [
  ...preflight.configs.recommended,
  {
    files: ['src/**'],
    rules: {
      'preflight/require-safety-comment-for-type-assertion': 'off',
      'preflight/no-runtime-typeof': 'off',
    },
  },
];
```

Three of them take options:

- `error-class-sets-name` — `selfNamingBases` (default `[]`) lists base classes that set `name` themselves, such as `DomainError`. Their subclasses are exempt; with typed linting, so are deeper descendants.
- `no-runtime-typeof` — `allowInTypeGuards` (default `false` on the rule, set to `true` by `recommended`) exempts `typeof` inside a function declaring a `value is T` return type.
- `no-shape-in-symbol-names` — `terms` (default `['shape']`) replaces the banned substring list.

### go-no-go rules

The blocking gate — all `error`, chosen to be false-positive-safe. Also included in `recommended`.

#### error-class-sets-name

**Set: go-no-go · autofixable.** Requires `Error` subclasses (any superclass identifier ending in `Error`, e.g. `AppError`) to set `name` — via a `name` property or `this.name = …` in the constructor. Otherwise `err.name`, `toString()`, and stack traces all report the base class, defeating log filtering and name-based checks across serialization boundaries.

```ts
class TimeoutError extends Error {} // ✗ — errors identify as "Error"

class TimeoutError extends Error {
  override name = 'TimeoutError'; // ✓
}
```

[Full docs →](./docs/rules/error-class-sets-name.md)

#### no-loose-functions

**Set: go-no-go · has options.** Flags module-level `function` declarations (including `export` and `export default` forms) and top-level `const`/`let`/`var` bindings initialized with an arrow or function expression — behavior belongs on a service or class. Bindings whose name ends with an allowlisted suffix are exempt: `Schema` and `Validator` always, plus any you add via the `allowedSuffixes` option. Nested functions and IIFEs are never flagged.

```ts
const doThing = () => {}; // ✗
const userSchema = z.object({}); // ✓ — allowlisted suffix
```

[Full docs →](./docs/rules/no-loose-functions.md)

#### no-paragraph-comments

**Set: go-no-go.** Flags narrative comment blocks: two or more consecutive `//` lines at the top of a file, and paragraph comments (a block comment, or a 2+ line run) floating above non-declaration code. Concepts belong in JSDoc on the declaration they describe. Single why-comments, JSDoc attached to a declaration — including class and interface members — license headers, shebangs, and `eslint-*` directives are left alone.

[Full docs →](./docs/rules/no-paragraph-comments.md)

#### no-planning-identifiers

**Set: go-no-go · has options.** Catches planning-system identifiers — `Phase 2`, ticket IDs like `KAN-20`, `PLAN.md`, "from a previous phase" — in comments and strings, where they outlive the systems that gave them meaning. Comment hits get a remove *suggestion* (never auto-applied); string hits are report-only. Suppress an intentional hit with an `eslint-disable` directive.

```ts
// resolves D-09 open redirect  ✗
/* Phase 2: wire the adapters */  // ✗
```

Three additive options teach it your team's vocabulary — the built-in patterns always stay active:

```js
'preflight/no-planning-identifiers': ['error', {
  prefixes: ['ACME', 'GH'],   // sugar → catches ACME-42, GH-7
  patterns: ['sprint \\d+'],  // full regex escape hatch
  allow: ['CVE-\\d+'],        // exempt terms (regex source)
}],
```

`prefixes` compiles each entry to `\b<prefix>-\d+\b` with the prefix matched literally. `allow` adds to a built-in allowlist of standards such as `UTF-16`, `ISO-8601` and `RFC-3339`, which are not flagged. The default `\b[A-Z]{3,}-\d{2,}` already catches most uppercase ticket IDs, so `prefixes` is for the shapes it misses — short (`GH-7`, `T-3`) and non-uppercase (`gh-7`) ones.

[Full docs →](./docs/rules/no-planning-identifiers.md)

#### no-switch-with-nested-if

**Set: go-no-go.** Flags an `if` statement that is a direct child of a `switch` case (or one block-statement deep inside it). Once a case needs its own conditional, the branching has outgrown the `switch` — split it into more cases, extract a function, or use a lookup. An `if` inside a deeper structure (loop body, `try`, callback) is left alone.

```ts
switch (x) {
  case 1:
    if (y) doA(); // ✗
    break;
}
```

[Full docs →](./docs/rules/no-switch-with-nested-if.md)

#### no-throw-helpers

**Set: go-no-go.** Bans functions whose entire body is a single `throw` statement — they hide the error type behind an extra call frame and defeat TypeScript's control-flow narrowing at the call site. Throw a named error class inline instead. (Class and object methods count too.)

```ts
function fail() { throw new AppError(); } // ✗
if (!user) throw new UserNotFoundError(id); // ✓ — inline at the call site
```

[Full docs →](./docs/rules/no-throw-helpers.md)

### recommended-only rules

Added by `recommended` on top of the go-no-go set. More heuristic, so they're kept out of the blocking gate.

#### constructor-single-props

**Set: recommended.** Requires constructors to take a single props object, banning the `constructor(config, deps)` split. TypeScript parameter properties each count as one parameter, so the shorthand split is flagged too. Multiple parameters make call sites order-dependent and resist the schema-validation pattern the charter prescribes.

```ts
class Service {
  constructor(config: Config, deps: Deps) {} // ✗
}
```

[Full docs →](./docs/rules/constructor-single-props.md)

#### service-shape

**Set: recommended.** Enforces the `interface → class → optional singleton` shape for service-shaped concepts. Flags a `default<Name>` binding typed as a same-module interface but initialized with an object literal, and a `create<Name>` factory that returns an object literal or closure instead of a class instance (indirect returns are traced within the factory's own scope).

```ts
interface Foo { run(): void; }
const defaultFoo: Foo = { run() {} }; // ✗
function createFoo() { return { do() {} }; } // ✗
```

[Full docs →](./docs/rules/service-shape.md)

#### no-comments

**Set: recommended · has options.** Reports every comment except a `/** */` doc comment directly before a declaration (class, interface, type alias, function, enum, variable, class member, interface or type-literal member, object-literal property, or an `export` wrapping one) and directives: comments starting with an entry of `allowPrefixes` (`eslint-disable`, `eslint-enable`, `@ts-expect-error`, `@ts-ignore`, `prettier-ignore`, `c8 ignore`, `v8 ignore`, `istanbul ignore`, `SAFETY:`) or `additionalPrefixes` (for annotations other rules require, such as `raw-sql:`). ESLint inline config (`/* eslint … */`, `/* global */`), triple-slash directives and shebangs always pass. A `/** */` floating in a function body is reported, so doc syntax can't slip a comment through. Report-only.

`no-comments` makes `no-paragraph-comments` redundant inside `recommended`; the latter stays in `go-no-go` for repos that don't adopt `recommended`. Code with heavy narrative commenting needs a cleanup or a temporary `files` override when adopting it.

```ts
const timeout = 30; // seconds ✗

/** Unique across tenants. */
id: string; // ✓ — on an interface property
```

[Full docs →](./docs/rules/no-comments.md)

### Layout rules

`module-layout`, `test-location`, `test-file-naming` and `max-directory-entries` check where files sit, not what they contain. Unlike every other preflight rule, they **read the filesystem**: each one looks at the folders around the linted file (the nearest `package.json` marks the package root) and reads them fresh on every file, so they stay correct in a long-running editor session. They report once per file, at line 1.

Because folder conventions differ between repos, these rules live in their own opt-in `layout` config and are never part of `go-no-go` or `recommended`. **Each repo has to configure them.** `module-layout` does nothing until it is given options; the other three run with the defaults shown in their docs.

```js
import preflight from '@good-ground-collective/preflight';

export default [
  ...preflight.configs.recommended,
  ...preflight.configs.layout,
  {
    rules: {
      'preflight/module-layout': ['error', {
        ...preflight.layouts.module, // or preflight.layouts.slice
        topLevel: { dirs: ['packages', 'config'], files: ['index.ts'] },
      }],
      'preflight/test-file-naming': ['error', { module: { marker: 'module.ts' } }],
    },
  },
];
```

`preflight.layouts.module` is the full module → role → concept layout, where a module is any folder holding a file named exactly `module.ts` (override with `module.marker` or `module.match`), and `preflight.layouts.slice` is the lighter slice → `models/` / `services/` / `definitions/` layout. Both are plain option objects, so spread one and override what differs. See [`module-layout`](docs/rules/module-layout.md) for every option.

### Also enforced by the presets

Beyond the `preflight/` rules, both shared configs turn on a few third-party rules: `@typescript-eslint/member-ordering`, `@typescript-eslint/naming-convention`, and `unicorn/filename-case` in `go-no-go`, plus `@typescript-eslint/consistent-type-imports`, `@typescript-eslint/no-explicit-any`, `import-x/no-default-export`, `max-lines` (300, skipping blank lines and comments), `max-lines-per-function` (60, same skips) and `@eslint-community/eslint-comments/require-description` (every `eslint-disable` needs a `-- reason`) in `recommended`. Both configs set `linterOptions.reportUnusedDisableDirectives: 'error'`, so a stale `eslint-disable` fails the lint. See the config source for the exact settings.

#### Member order

`@typescript-eslint/member-ordering` fixes one order for class members, visibility descending within each tier:

| # | Tier |
| --- | --- |
| 1 | Index signatures (`readonly` and mutable share a rank) |
| 2 | Instance fields — `public`, `protected`, `private`, `#private`, then `abstract` |
| 3 | The constructor |
| 4 | Accessors — `get` before its `set`, instance then `abstract` |
| 5 | Instance methods — `public`, `protected`, `private`, `#private`, then `abstract` |
| 6 | Static fields, then `static {}` initialization blocks |
| 7 | Static accessors, then static methods |

Two choices in there are worth naming, because either direction is defensible:

- **Accessors sit above the methods**, on the reasoning that a getter is a field-like read and belongs nearer the state it exposes.
- **Abstract members sort last within their own tier** rather than forming one block after the constructor, so a base class reads as fields-then-methods like any other.

The list names every category explicitly, including `#private` members and static accessors. That is deliberate rather than verbose: `memberTypes` is **exhaustive, not a prefix** — a category absent from the array is unranked and may appear anywhere without violating the rule. A partial list silently has no opinion about whatever it omits.

Members whose category the list ranks by a *more specific* name win over a broader one, so `readonly` and decorated members follow their visibility tier rather than needing entries of their own.

One limit: this orders **classes only**. Interface and type-literal members match only the unqualified `field`/`method` names — they have no visibility or scope to rank — so the preset deliberately says nothing about the order of members inside an `interface` or `type`.

#### File naming

`unicorn/filename-case` is scoped by extension, because the correct case is a property of the framework rather than of the language:

| Files | Allowed |
| --- | --- |
| `**/*.ts` | `kebab-case` |
| `**/*.tsx`, `**/*.jsx` | `kebab-case` **or** `PascalCase` |

JSX files accept both rather than mandating `PascalCase`, because hooks, context modules and tests (`user-card.test.tsx`) share those extensions with components. `UserCard.tsx` and `use-auth.tsx` both pass; `user_card.tsx` does not.

Directory names owned by the tooling ecosystem are exempt, since renaming them breaks test discovery and module mocking:

```js
ignore: [/^__(tests|mocks|snapshots|fixtures)__$/]
```

Note that `ignore` short-circuits the whole rule for a path, so this exempts everything *inside* `__tests__` — file names included — not just the directory name itself. `unicorn/filename-case` offers no narrower option.

Listing `**/*.jsx` means the preset lints `.jsx` files, which the `**/*.ts`/`**/*.tsx` rule blocks do not otherwise match. Those files are parsed with JSX enabled, but only `filename-case` applies to them.

#### Naming

`@typescript-eslint/naming-convention` draws one line: **names you choose** are enforced, **names a third party chose** are not.

| What | Required |
| --- | --- |
| Static class properties | `UPPER_CASE` |
| Instance class properties, parameter properties | `camelCase` (leading `_` allowed) |
| Variables, parameters, functions | `camelCase` |
| `NULL_`/`UNKNOWN_` null-object constants | `UPPER_CASE` |
| `const` bindings ending `Schema` or `Validator` | `camelCase` **or** `PascalCase` |
| Types, interfaces, enums | `PascalCase` (no `I` prefix) |
| Object-literal keys | any deliberate case |

The `Schema`/`Validator` allowance uses the same suffix list that exempts a binding from [`no-loose-functions`](#no-loose-functions), so `export const UserSchema = z.object({})` satisfies both rules. The two are built from one constant, not kept in step by hand.

**Object-literal keys** accept `camelCase`, `PascalCase`, `snake_case` and `UPPER_CASE`. Keys are overwhelmingly a wire format rather than a name — `issue_number` is Octokit's spelling, `Authorization` is the HTTP header, `JIRA_HOST` is the env var — and the previous `camelCase` mandate enforced casing on exactly the half of a contract that happened to be identifier-safe:

```ts
const HEADING_KEYS: Record<string, SectionKey> = {
  'Problem Statement': 'problemStatement',   // exempt: requires quotes
  Solution: 'solution',                      // was an error
};
```

Keys that join tokens with a double underscore are exempt outright — `ThinkLPNext__Status__c` (a Salesforce custom field) and `Foo__r` relationship fields match no standard case, so they pass on shape rather than being forced into quotes. Only a single-token key in no deliberate case at all (`issue_Number`) still fails. Class properties are unaffected — `class A { issue_number = 1 }` is still an error, because class state is yours to name.

Members of `interface`/`type` declarations are not checked, for the same reason: they routinely mirror an API response shape.

## Go

Go projects get the same two tiers as golangci-lint v2 configs in [`go/`](go/): [`go-no-go.golangci.yml`](go/go-no-go.golangci.yml), the blocking gate, and [`recommended.golangci.yml`](go/recommended.golangci.yml), its superset. They select the linters the flight-rules Go coding charter names in its review tiers. They are not part of the npm package.

golangci-lint has no config inheritance, so copy a preset to `.golangci.yml` at the root of your module, pinned to a release tag:

```sh
curl -fsSL -o .golangci.yml \
  https://raw.githubusercontent.com/Good-Ground-Collective/preflight/<tag>/go/go-no-go.golangci.yml
golangci-lint run ./...
```

Change the copy freely: a linter you remove or exclude is a deliberate waiver, and the reviewer treats it that way. Run `go fix ./...` alongside the linter; it applies the rewrites `modernize` reports.

`go/testdata/` holds an idiomatic module that must lint clean under both presets and a sloppy one that must trip each linter the presets rely on. CI runs `go/testdata/check-presets.sh` against both.

## Registry auth

GitHub Packages requires a token to install. Add these two lines to `.npmrc` — both are safe to commit, since `${GITHUB_TOKEN}` is an env-var reference that npm expands at read time, not your actual token:

```
@good-ground-collective:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

Then provide the token via your environment:

```sh
export GITHUB_TOKEN=<a classic PAT with the read:packages scope>
```

In GitHub Actions, no PAT is needed — set `NODE_AUTH_TOKEN: ${{ secrets.GITHUB_TOKEN }}` on your install step and give the job `permissions: packages: read`.

## License

[MIT License](LICENSE)

### Third-party

The sixteen rules marked as ported in the table above come from [dmmulroy/anti-slop](https://github.com/dmmulroy/anti-slop), which is MIT licensed. See [NOTICE](NOTICE) for the upstream copyright and license text.
