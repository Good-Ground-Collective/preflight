import type { TSESTree } from '@typescript-eslint/utils';
import { createRule } from '../utils.js';

/**
 * Built-in patterns are always active; user-supplied `prefixes` and `patterns`
 * extend them. They are kept deliberately specific (digits required, exact file
 * names) — note that the uppercase-prefix pattern matches any ticket-style ID,
 * including todo-style tags with two digits; see the rule docs.
 */
const defaultPatterns = [
  'Phase \\d',
  'D-\\d\\d',
  'T-\\d-\\d\\d',
  '\\b[A-Z]{3,}-\\d{2,}',
  'PLAN\\.md',
  'CONTEXT\\.md',
  // eslint-disable-next-line preflight/no-planning-identifiers -- the pattern list must spell out the phrases it bans
  'from a previous phase',
];

/**
 * Built-in allowlist of standards and encodings whose names look like ticket
 * keys. Each entry is tied to the standard's real number shape so a project
 * key that merely shares the prefix is still caught at other numbers.
 */
const defaultAllow = [
  String.raw`UTF-(?:16|32)(?:BE|LE)?`,
  String.raw`UCS-\d+`,
  String.raw`ISO-\d{3,5}`,
  String.raw`IEC-\d{3,5}`,
  String.raw`IEEE-\d{3,4}`,
  String.raw`ECMA-\d{3}`,
  String.raw`RFC-[1-9]\d{2,3}`,
  String.raw`SHA-(?:224|256|384|512)`,
  String.raw`AES-(?:128|192|256)`,
  String.raw`RSA-(?:1024|2048|3072|4096)`,
  String.raw`CRC-(?:16|32|64)`,
];

type Options = [{ patterns?: string[]; prefixes?: string[]; allow?: string[] }];
type MessageIds = 'planningIdentifier' | 'removeComment';

export const rule = createRule<Options, MessageIds>({
  name: 'no-planning-identifiers',
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow planning-system identifiers (phase numbers, ticket IDs, plan-file names) in comments and strings',
    },
    hasSuggestions: true,
    messages: {
      planningIdentifier:
        "Planning-system identifier '{{match}}' in {{kind}}. Planning references outlive the systems that gave them meaning; describe the code on its own terms.",
      removeComment: 'Remove this comment.',
    },
    schema: [
      {
        type: 'object',
        properties: {
          patterns: {
            type: 'array',
            items: { type: 'string' },
            description:
              'Additional regular expressions to flag, in addition to the built-in patterns.',
          },
          prefixes: {
            type: 'array',
            items: { type: 'string' },
            description:
              'Ticket prefixes to flag when followed by a hyphen and digits. Matched literally; sugar over `patterns`.',
          },
          allow: {
            type: 'array',
            items: { type: 'string' },
            description:
              'Regular expressions for terms to exempt, in addition to the built-in allowlist. A hit inside text an entry matches is dropped.',
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ patterns: [], prefixes: [], allow: [] }],
  create(context, [options]) {
    const { sourceCode } = context;

    /** Escape a prefix so regex metacharacters in it match themselves. */
    function escapeForRegex(literal: string): string {
      return literal.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
    }

    const prefixPatterns = (options.prefixes ?? []).map(
      (prefix) => String.raw`\b${escapeForRegex(prefix)}-\d+\b`,
    );

    const regexes = [
      ...defaultPatterns,
      ...prefixPatterns,
      ...(options.patterns ?? []),
    ].map((pattern) => {
      try {
        return new RegExp(pattern, 'g');
      } catch (error) {
        throw new Error(
          `no-planning-identifiers: invalid pattern ${JSON.stringify(pattern)}: ${String(error)}`,
        );
      }
    });

    const allowRegexes = [...defaultAllow, ...(options.allow ?? [])].map(
      (entry) => {
        try {
          return new RegExp(entry, 'g');
        } catch (error) {
          throw new Error(
            `no-planning-identifiers: invalid allow entry ${JSON.stringify(entry)}: ${String(error)}`,
          );
        }
      },
    );

    /** Spans of `text` matched by any allow entry, as [start, end) pairs. */
    function allowedSpans(text: string): Array<[number, number]> {
      return allowRegexes.flatMap((regex) =>
        [...text.matchAll(regex)]
          .filter((match) => match[0].length > 0)
          .map((match): [number, number] => [
            match.index ?? 0,
            (match.index ?? 0) + match[0].length,
          ]),
      );
    }

    function isAllowed(
      spans: Array<[number, number]>,
      match: RegExpMatchArray,
    ): boolean {
      const start = match.index ?? 0;
      const end = start + match[0].length;
      return spans.some(([from, to]) => from <= start && end <= to);
    }

    function reportNodeMatches(
      node: TSESTree.Node,
      text: string,
      kind: string,
    ): void {
      const spans = allowedSpans(text);
      for (const regex of regexes) {
        for (const match of text.matchAll(regex)) {
          if (isAllowed(spans, match)) {
            continue;
          }
          context.report({
            node,
            messageId: 'planningIdentifier',
            data: { match: match[0], kind },
          });
        }
      }
    }

    return {
      Literal(node): void {
        if (typeof node.value !== 'string') {
          return;
        }
        reportNodeMatches(node, node.value, 'string');
      },
      TemplateElement(node): void {
        reportNodeMatches(
          node,
          node.value.cooked ?? node.value.raw,
          'template literal',
        );
      },
      'Program:exit'(): void {
        for (const comment of sourceCode.getAllComments()) {
          // ESLint directive comments legitimately reference rule machinery.
          if (comment.value.trim().startsWith('eslint')) {
            continue;
          }
          const spans = allowedSpans(comment.value);
          for (const regex of regexes) {
            for (const match of comment.value.matchAll(regex)) {
              if (isAllowed(spans, match)) {
                continue;
              }
              // The comment's value starts 2 characters after its range
              // start (`//` or `/*`).
              const start = comment.range[0] + 2 + (match.index ?? 0);
              context.report({
                loc: {
                  start: sourceCode.getLocFromIndex(start),
                  end: sourceCode.getLocFromIndex(start + match[0].length),
                },
                messageId: 'planningIdentifier',
                data: { match: match[0], kind: 'comment' },
                suggest: [
                  {
                    messageId: 'removeComment',
                    fix: (fixer) => fixer.remove(comment),
                  },
                ],
              });
            }
          }
        }
      },
    };
  },
});
