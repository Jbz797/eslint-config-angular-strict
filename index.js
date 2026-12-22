import angularEslintPlugin from '@angular-eslint/eslint-plugin';
import angularTemplatePlugin from '@angular-eslint/eslint-plugin-template';
import angularTemplateParser from '@angular-eslint/template-parser';
import jsonPlugin from '@eslint/json';
import markdownPlugin from '@eslint/markdown';
import stylistic from '@stylistic/eslint-plugin';
import tsEslintPlugin from '@typescript-eslint/eslint-plugin';
import tsEslintParser from '@typescript-eslint/parser';
import { configs, rules } from 'eslint-config-airbnb-extended';
import gitignore from 'eslint-config-flat-gitignore';
import importXPlugin from 'eslint-plugin-import-x';
import perfectionistPlugin from 'eslint-plugin-perfectionist';
import tomlPlugin from 'eslint-plugin-toml';
import unicornPlugin from 'eslint-plugin-unicorn';
import ymlPlugin from 'eslint-plugin-yml';

import { noRestrictedSyntaxOverrides, noRestrictedSyntaxRule } from './rules/file-conventions.js';

// @angular-eslint v22 dropped the `configs` export — manually enable all rules instead
const enableAllRules = (plugin, prefix) => Object.fromEntries(Object.keys(plugin.rules).map(k => [`${prefix}/${k}`, 'error']));

// The language plugins ship their presets as arrays whose rules carry no `files` — merge them so they stay scoped to our own blocks
const presetRules = preset => Object.assign({}, ...preset.map(config => config.rules));

// Same line length for every file type that has a rule for it: JSON and Markdown have none
const maxLength = ['error', { code: 165, tabWidth: 2 }];

// Data files get their own language blocks below: the JavaScript presets must not reach them
const dataFiles = ['**/*.json', '**/*.json5', '**/*.jsonc', '**/*.md', '**/*.toml', '**/*.yaml', '**/*.yml'];

export default [
  { ignores: ['dist/**', 'node_modules/**'] }, // Alone in its object, `ignores` is global: mixed with other keys it only applies to that block
  gitignore({ strict: false }), // What Git ignores is not linted either: the nearest `.gitignore` is read from the working directory up, if there is one

  {
    plugins: {
      '@angular-eslint/template': angularTemplatePlugin,
      '@stylistic': stylistic,
      '@typescript-eslint': tsEslintPlugin,
      'import-x': importXPlugin,
    },
    settings: { perfectionist: { type: 'natural' } },
  },

  ...configs.base.all,
  {
    ...perfectionistPlugin.configs['recommended-natural'],
    ignores: dataFiles,
    rules: {
      ...perfectionistPlugin.configs['recommended-natural'].rules,
      // No blank line between the names of one import or export: it would split nothing, the sort runs across it
      'perfectionist/sort-named-exports': ['error', { newlinesInside: 0, order: 'asc', type: 'natural' }],
      'perfectionist/sort-named-imports': ['error', { newlinesInside: 0, order: 'asc', type: 'natural' }],
    },
  },
  rules.base.importsStrict,
  rules.typescript.typescriptEslintStrict,
  { ...unicornPlugin.configs.all, ignores: ['**/*.html', ...dataFiles] }, // Unicorn is not built for Angular templates: nothing to report, and several rules crash

  // TypeScript and JavaScript files: everything that needs neither types nor Angular
  {
    files: ['**/*.cjs', '**/*.js', '**/*.mjs', '**/*.ts'],
    rules: {
      // ESLint rules
      'class-methods-use-this': 'off',
      complexity: ['error', { max: 25 }],
      'default-case': ['error', { commentPattern: '^[Nn]o default$' }], // prefer-switch writes `// No default`; airbnb's pattern lost ESLint's case-insensitive flag
      'max-depth': 'error',
      'max-lines': ['error', { max: 500, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': ['error', { IIFEs: true, max: 200, skipBlankLines: true, skipComments: true }], // extreme cases only, other limits bound the rest
      'max-nested-callbacks': 'error',
      'no-continue': 'off', // conflicts with unicorn/prefer-continue, which requires the early continue this rule forbids
      'no-fallthrough': 'off',
      'no-loop-func': 'error',
      'no-param-reassign': ['error', { props: false }],
      'no-plusplus': 'off',
      'no-return-assign': 'off',
      'no-underscore-dangle': ['error', { allowAfterThis: true }],
      'no-unmodified-loop-condition': ['error', { checkConditionalExpressions: true }],
      radix: ['error', 'as-needed'],

      // Import rules
      'import-x/no-anonymous-default-export': 'error',
      'import-x/no-cycle': ['error', { maxDepth: 2 }],
      'import-x/no-deprecated': 'error',
      'import-x/order': 'off', // perfectionist orders the imports: no layout satisfies both
      'import-x/prefer-default-export': 'off',

      // Stylistic rules
      '@stylistic/array-bracket-newline': ['error', 'consistent'],
      '@stylistic/array-element-newline': ['error', { consistent: true, multiline: true }],
      '@stylistic/arrow-parens': ['error', 'as-needed', { requireForBlockBody: true }],
      '@stylistic/lines-between-class-members': 'off',
      '@stylistic/max-len': maxLength,
      '@stylistic/newline-per-chained-call': ['error', { ignoreChainWithDepth: 5 }],
      '@stylistic/no-confusing-arrow': 'off',
      '@stylistic/no-extra-parens': [
        'error',
        'all',
        // `SpreadElement`: unicorn/require-spread-parentheses wants `...(a && b)`, the two fixers would fight otherwise
        { ignoredNodes: ['ConditionalExpression', 'SpreadElement'], nestedBinaryExpressions: false, returnAssign: false },
      ],
      '@stylistic/object-curly-newline': ['error', { consistent: true, multiline: true }], // what fits a line stays on it
      '@stylistic/padded-blocks': ['error', { blocks: 'never', classes: 'always', switches: 'never' }],
      '@stylistic/padding-line-between-statements': [
        'error',
        { blankLine: 'always', next: { lineMode: 'multiline', selector: '*' }, prev: { lineMode: 'multiline', selector: '*' } },
        { blankLine: 'any', next: 'import', prev: 'import' },
        { blankLine: 'never', next: 'case', prev: '*' },
        { blankLine: 'never', next: 'default', prev: '*' },
      ],

      // Perfectionist rules
      'perfectionist/sort-arrays': [
        'error',
        {
          newlinesInside: 0, // no blank line between the entries of `imports`, `providers` or `hostDirectives`
          useConfigurationIf: {
            matchesAstSelector: 'Property[key.name=/^(hostDirectives|imports|providers)$/] > ArrayExpression',
          },
        },
      ],
      'perfectionist/sort-classes': [
        'error',
        {
          customGroups: [
            { elementValuePattern: String.raw`(?<![.\w])inject\s*(<[^>]+>)?\(`, groupName: 'inject-calls' },
            { groupName: 'decorated-public', modifiers: ['decorated', 'public'] },
            { groupName: 'decorated-private', modifiers: ['decorated', 'private'] },
            { groupName: 'ctor', selector: 'constructor' },
            {
              elementNamePattern: '^(init|ng(OnChanges|OnInit|DoCheck|AfterContentInit|AfterContentChecked|AfterViewInit|AfterViewChecked|OnDestroy))$',
              groupName: 'lifecycle',
            },
            {
              anyOf: [
                { modifiers: ['private'], selector: 'get-method' },
                { modifiers: ['private'], selector: 'set-method' },
              ],
              groupName: 'private-accessors',
            },
            {
              anyOf: [
                { modifiers: ['private'], selector: 'method' },
                { modifiers: ['private'], selector: 'function-property' },
              ],
              groupName: 'private-methods',
            },
            {
              anyOf: [
                { modifiers: ['protected'], selector: 'get-method' },
                { modifiers: ['protected'], selector: 'set-method' },
              ],
              groupName: 'protected-accessors',
            },
            {
              anyOf: [
                { modifiers: ['protected'], selector: 'method' },
                { modifiers: ['protected'], selector: 'function-property' },
              ],
              groupName: 'protected-methods',
            },
            { anyOf: [{ selector: 'get-method' }, { selector: 'set-method' }], groupName: 'public-accessors' },
            { anyOf: [{ selector: 'method' }, { selector: 'function-property' }], groupName: 'public-methods' },
            { elementValuePattern: '^[A-Z][A-Z0-9_]*$', groupName: 'public-constant-aliases', modifiers: ['public', 'readonly'] },
            { elementValuePattern: '^[A-Z][A-Z0-9_]*$', groupName: 'protected-constant-aliases', modifiers: ['protected', 'readonly'] },
            { elementValuePattern: '^[A-Z][A-Z0-9_]*$', groupName: 'private-constant-aliases', modifiers: ['private', 'readonly'] },
            {
              anyOf: [
                { modifiers: ['public', 'readonly'], selector: 'property' },
                { modifiers: ['public', 'readonly'], selector: 'accessor-property' },
              ],
              groupName: 'public-readonly-fields',
            },
            {
              anyOf: [
                { modifiers: ['protected', 'readonly'], selector: 'property' },
                { modifiers: ['protected', 'readonly'], selector: 'accessor-property' },
              ],
              groupName: 'protected-readonly-fields',
            },
            {
              anyOf: [
                { modifiers: ['private', 'readonly'], selector: 'property' },
                { modifiers: ['private', 'readonly'], selector: 'accessor-property' },
              ],
              groupName: 'private-readonly-fields',
            },
          ],
          groups: [
            'inject-calls',
            'public-constant-aliases',
            'protected-constant-aliases',
            'private-constant-aliases',
            'decorated-public',
            'decorated-private',
            ['property', 'accessor-property', 'static-property', 'static-accessor-property'],
            'public-readonly-fields',
            ['protected-property', 'protected-accessor-property', 'protected-static-property', 'protected-static-accessor-property'],
            'protected-readonly-fields',
            ['private-property', 'private-accessor-property', 'private-static-property', 'private-static-accessor-property'],
            'private-readonly-fields',
            'ctor',
            'static-block',
            { group: 'lifecycle', newlinesInside: 1, type: 'unsorted' },
            { group: 'public-accessors', newlinesInside: 1 },
            { group: 'public-methods', newlinesInside: 1 },
            { group: 'protected-accessors', newlinesInside: 1 },
            { group: 'protected-methods', newlinesInside: 1 },
            { group: 'private-accessors', newlinesInside: 1 },
            { group: 'private-methods', newlinesInside: 1 },
            'unknown',
          ],
          newlinesBetween: 1,
          newlinesInside: 0,
        },
      ],
      'perfectionist/sort-imports': [
        'error',
        {
          customGroups: [
            { elementNamePattern: '^@angular/', groupName: 'angular' },
            { elementNamePattern: '^@nestjs/', groupName: 'nestjs' },
            { elementNamePattern: '^firebase', groupName: 'firebase' },
            { elementNamePattern: '^ng-zorro-antd/', groupName: 'ng-zorro' },
          ],
          groups: [
            'value-builtin',
            'angular',
            'nestjs',
            'firebase',
            'ng-zorro',
            'value-external',
            'value-internal',
            'value-parent',
            'value-sibling',
            'value-index',
            'unknown',
          ],
        },
      ],
      'perfectionist/sort-objects': [
        'error',
        {
          type: 'unsorted',
          useConfigurationIf: { callingFunctionNamePattern: '^(Component|Directive|NgModule|Pipe)$' },
        },
        {},
      ],

      // Unicorn rules
      'unicorn/consistent-arrow-return-style': 'off', // conflicts with airbnb's `arrow-body-style: as-needed`, the two fixers fight
      'unicorn/consistent-class-member-order': 'off', // perfectionist/sort-classes orders the members
      'unicorn/consistent-function-scoping': ['error', { checkArrowFunctions: false }],
      'unicorn/name-replacements': ['error', { allowList: { Prop: true } }], // a scene prop, not a property
      'unicorn/new-for-builtins': 'off',
      'unicorn/no-abusive-eslint-disable': 'off',
      'unicorn/no-array-front-mutation': 'off',
      'unicorn/no-barrel-files': 'off',
      'unicorn/no-for-each': 'off',
      'unicorn/no-null': 'off',
      'unicorn/no-this-outside-of-class': 'off',
      'unicorn/no-two-element-array-literal-loop': 'off', // opt-in upstream: a two-item loop often shares one long operation that would otherwise be written twice
      'unicorn/no-unnecessary-array-flat-map': 'off', // `cond ? [x] : []` is the usual zero-or-one idiom, unwrapping it mixes objects and arrays
      'unicorn/prefer-await': 'off',
      'unicorn/prefer-combined-guards': ['error', { checkCompoundConditions: true }], // the base rule already merges simple consecutive guards, stay consistent
      'unicorn/prefer-continue': ['error', { maximumStatements: 2 }], // two coupled statements read better wrapped than behind an inverted guard
      'unicorn/prefer-early-return': ['error', { maximumStatements: 2 }], // same threshold as prefer-continue, so loops and functions follow one rule
      'unicorn/prefer-includes-over-repeated-comparisons': ['error', { minimumComparisons: 6 }],
      'unicorn/prefer-number-coercion': 'off', // `Number()` reads a CSS length like `30.8px` as NaN, and Typed OM gives the declared ratio, not the used pixels
      'unicorn/prefer-split-limit': 'off',
      'unicorn/prefer-temporal': 'off',
      'unicorn/prefer-ternary': ['error', 'only-single-line'], // a guard followed by a multi-line return reads better as if/return
      'unicorn/prefer-top-level-await': 'off',
      'unicorn/switch-case-braces': ['error', 'avoid'],
      'unicorn/try-complexity': ['error', { max: 5 }],
    },
  },

  // TypeScript files configuration
  {
    files: ['**/*.ts'],
    languageOptions: { parser: tsEslintParser },
    plugins: { '@angular-eslint': angularEslintPlugin },
    rules: {
      // Angular ESLint rules (all preset + overrides)
      ...enableAllRules(angularEslintPlugin, '@angular-eslint'),
      '@angular-eslint/component-class-suffix': ['error', { suffixes: ['App', 'Component', 'Drawer', 'Modal', 'Page'] }],
      '@angular-eslint/component-selector': 'off',
      '@angular-eslint/no-input-prefix': ['error', { prefixes: ['can', 'has', 'is', 'should'] }], // HTML-like inputs: `[disabled]`, not `[isDisabled]`
      '@angular-eslint/prefer-on-push-component-change-detection': 'off',
      '@angular-eslint/prefer-standalone': ['error', { allowExplicitStandalone: false }], // standalone is the default, an explicit `true` is noise
      '@angular-eslint/reactive-context-must-read-signal': ['error', { checkResources: true, followLocalCalls: true }],
      '@angular-eslint/use-component-selector': 'off',

      // ESLint rules
      'no-restricted-syntax': noRestrictedSyntaxRule,

      // Import rules
      'import-x/no-commonjs': 'error',
      'import-x/no-import-module-exports': 'off',
      'import-x/no-unused-modules': ['error', { unusedExports: true }],

      // TypeScript ESLint rules
      '@typescript-eslint/consistent-type-assertions': [
        'error',
        { arrayLiteralTypeAssertions: 'never', assertionStyle: 'as', objectLiteralTypeAssertions: 'never' },
      ],
      '@typescript-eslint/consistent-type-exports': 'off',
      '@typescript-eslint/consistent-type-imports': ['error', { prefer: 'no-type-imports' }],
      '@typescript-eslint/explicit-member-accessibility': [
        'error',
        {
          accessibility: 'explicit',
          ignoredMethodNames: [
            'ngAfterContentChecked',
            'ngAfterContentInit',
            'ngAfterViewChecked',
            'ngAfterViewInit',
            'ngDoCheck',
            'ngOnChanges',
            'ngOnDestroy',
            'ngOnInit',
          ],
          overrides: { accessors: 'explicit', constructors: 'no-public', methods: 'explicit', parameterProperties: 'explicit', properties: 'explicit' },
        },
      ],
      '@typescript-eslint/naming-convention': [
        'error',
        { format: ['camelCase'], selector: 'function' },
        { format: ['camelCase', 'PascalCase'], selector: 'import' },
        { format: ['camelCase'], leadingUnderscore: 'forbid', modifiers: ['protected'], selector: 'memberLike' },
        { format: ['camelCase'], leadingUnderscore: 'forbid', modifiers: ['public'], selector: 'memberLike' },
        { format: ['camelCase'], leadingUnderscore: 'require', modifiers: ['private'], selector: 'memberLike' },
        { format: null, selector: 'objectLiteralMethod' }, // keys mirror outside names (`KeyG` key codes) whatever their value, as properties do
        { format: null, selector: 'objectLiteralProperty' },
        { format: ['camelCase'], selector: 'parameter', trailingUnderscore: 'allowSingleOrDouble' },
        { format: ['PascalCase'], selector: 'typeLike' },
        { format: ['camelCase', 'snake_case'], selector: 'typeProperty' },
        { format: null, modifiers: ['requiresQuotes'], selector: 'typeProperty' },
        { format: ['UPPER_CASE'], modifiers: ['const', 'exported'], selector: 'variable' },
        { filter: { match: true, regex: '[Tt]oken' }, format: ['PascalCase'], selector: 'variable' },
        { format: ['camelCase'], selector: 'variable' },
      ],
      '@typescript-eslint/no-base-to-string': 'error',
      '@typescript-eslint/no-deprecated': 'error',
      '@typescript-eslint/no-dynamic-delete': 'error',
      '@typescript-eslint/no-extraneous-class': ['error', { allowEmpty: true, allowStaticOnly: true }],
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-generated-empty-object-type': 'error',
      '@typescript-eslint/no-loop-func': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/no-unnecessary-condition': 'error',
      '@typescript-eslint/no-unnecessary-type-conversion': 'error',
      '@typescript-eslint/no-unnecessary-type-parameters': 'error',
      '@typescript-eslint/no-unsafe-enum-assignment': 'error',
      '@typescript-eslint/no-unused-destructure-type-properties': 'error',
      '@typescript-eslint/no-useless-default-assignment': 'error',
      '@typescript-eslint/prefer-readonly': 'error',
      '@typescript-eslint/promise-function-async': ['error', { checkArrowFunctions: false }],
      '@typescript-eslint/switch-exhaustiveness-check': ['error', { considerDefaultExhaustiveForUnions: true }], // only `// no default` switches need every case
      '@typescript-eslint/unbound-method': ['error', { ignoreStatic: true }],

      // Perfectionist rules
      'perfectionist/sort-intersection-types': ['error', { groups: ['unknown', 'nullish'] }],
      'perfectionist/sort-union-types': ['error', { groups: ['unknown', 'nullish'] }],

      // Unicorn rules
      'unicorn/prefer-regexp-exec': 'off', // @typescript-eslint/prefer-regexp-exec covers it with types, string patterns included; JavaScript keeps unicorn's
    },
  },
  // The CLI swaps environment files in at build time: no import names them. Not `ignoreExports`, which throws when its pattern matches no file
  { files: ['**/environments/*.ts'], rules: { 'import-x/no-unused-modules': 'off' } },

  // JavaScript files configuration
  {
    files: ['**/*.cjs', '**/*.js', '**/*.mjs'],
    languageOptions: { parserOptions: { ecmaVersion: 'latest' } }, // the airbnb base pins the parser to 2018, which predates `?.`, and `parserOptions` wins
    rules: {
      'import-x/extensions': ['error', 'ignorePackages'], // Node only resolves a relative ESM import with its extension
      'import-x/no-useless-path-segments': ['error', { commonjs: true, noUselessIndex: false }], // ESM has no directory import: `./index.js` cannot become `.`
      'no-restricted-syntax': 'off', // the airbnb base bans `for…of`; no-labels, no-with and guard-for-in still cover the rest of its list
    },
  },

  // HTML Template files configuration
  {
    files: ['**/*.html'],
    languageOptions: { parser: angularTemplateParser },
    rules: {
      // Angular ESLint template rules (all preset + overrides)
      ...enableAllRules(angularTemplatePlugin, '@angular-eslint/template'),
      '@angular-eslint/template/alt-text': 'off',
      '@angular-eslint/template/attributes-order': ['error', { alphabetical: true }],
      '@angular-eslint/template/button-has-type': 'off',
      '@angular-eslint/template/click-events-have-key-events': 'off',
      '@angular-eslint/template/cyclomatic-complexity': ['error', { maxComplexity: 8, variant: 'modified' }],
      '@angular-eslint/template/i18n': 'off',
      '@angular-eslint/template/interactive-supports-focus': 'off',
      '@angular-eslint/template/label-has-associated-control': 'off',
      '@angular-eslint/template/no-call-expression': 'off',
      '@angular-eslint/template/no-inline-styles': 'off',
      '@angular-eslint/template/prefer-ngsrc': 'off',
      '@angular-eslint/template/prefer-style-binding': ['error', { bindUnits: true }], // `[style.width.px]="30"` rather than the unit inside the value
      '@stylistic/max-len': maxLength,
    },
  },

  // JSON files configuration
  {
    files: ['**/*.json', '**/*.json5', '**/*.jsonc'],
    plugins: { json: jsonPlugin, unicorn: unicornPlugin },
    rules: {
      ...jsonPlugin.configs.recommended.rules,
      ...unicornPlugin.configs['recommended-json'].rules,
      'json/sort-keys': ['error', 'asc', { caseSensitive: false, natural: true }],
    },
  },
  { files: ['**/angular.json', '**/package.json', '**/tsconfig*.json'], rules: { 'json/sort-keys': 'off' } }, // their key order belongs to a tool or a convention
  { files: ['**/*.json'], language: 'json/json' },
  { files: ['**/*.json5'], language: 'json/json5' },
  { files: ['**/*.jsonc', '**/.vscode/*.json', '**/tsconfig*.json'], language: 'json/jsonc' }, // these tolerate comments, and this block wins over the `.json` one

  // Markdown files configuration
  {
    files: ['**/*.md'],
    language: 'markdown/gfm',
    plugins: { markdown: markdownPlugin, unicorn: unicornPlugin },
    rules: {
      ...presetRules(markdownPlugin.configs.recommended),
      ...unicornPlugin.configs['recommended-markdown'].rules,
      'markdown/table-column-count': 'error', // GFM only, so the CommonMark-based `recommended` dropped it in v9
      'unicorn/filename-case': ['error', { ignore: [String.raw`^[A-Z_]+\.md$`] }], // README.md, CHANGELOG.md, CLAUDE.md... are uppercase by convention
    },
  },

  // TOML files configuration
  {
    files: ['**/*.toml'],
    language: 'toml/toml',
    plugins: { toml: tomlPlugin, unicorn: unicornPlugin },
    rules: {
      ...presetRules(tomlPlugin.configs['flat/standard']),
      ...unicornPlugin.configs['recommended-toml'].rules,
      '@stylistic/max-len': maxLength,
      'toml/array-bracket-spacing': ['error', 'never'], // same as `@stylistic/array-bracket-spacing` on the TypeScript side
      'toml/array-element-newline': ['error', 'consistent'], // one element per line is not forced, only mixing both layouts is reported
    },
  },

  // YAML files configuration
  {
    files: ['**/*.yaml', '**/*.yml'],
    language: 'yml/yaml',
    plugins: { unicorn: unicornPlugin, yml: ymlPlugin },
    rules: { ...presetRules(ymlPlugin.configs['flat/standard']), ...unicornPlugin.configs['recommended-yaml'].rules, 'yml/max-len': maxLength },
  },

  ...noRestrictedSyntaxOverrides,
];
