import * as monaco from 'monaco-editor';
import { CORE_BUILTIN_NAMES, STDLIB_DOCS } from '../boa/stdlib';
import type { BoaSymbolInfo } from '../types/ide';
import {
  extractBoaSymbols,
  findBoaIdentifierReferences,
  findBoaSymbolDefinition,
  formatBoaSource,
} from '../utils/boaSymbols';

let registered = false;

export const BOA_LANGUAGE_ID = 'boa';

export function registerBoaLanguageSupport() {
  if (registered) return;
  registered = true;

  monaco.languages.register({
    id: BOA_LANGUAGE_ID,
    extensions: ['.boa'],
    aliases: ['Boa', 'boa'],
  });

  monaco.languages.setLanguageConfiguration(BOA_LANGUAGE_ID, {
    comments: {
      lineComment: '#',
      blockComment: ['/*', '*/'],
    },
    brackets: [
      ['{', '}'],
      ['[', ']'],
      ['(', ')'],
    ],
    autoClosingPairs: [
      { open: '{', close: '}' },
      { open: '[', close: ']' },
      { open: '(', close: ')' },
      { open: '"', close: '"' },
      { open: "'", close: "'" },
    ],
    surroundingPairs: [
      { open: '{', close: '}' },
      { open: '[', close: ']' },
      { open: '(', close: ')' },
      { open: '"', close: '"' },
      { open: "'", close: "'" },
    ],
    indentationRules: {
      increaseIndentPattern: /^.*:\s*(#.*|\/\/.*)?$|^\s*\{[^}"']*$/,
      decreaseIndentPattern: /^\s*(else\b.*:|[\}\]]\s*$)/,
    },
  });

  monaco.languages.setMonarchTokensProvider(BOA_LANGUAGE_ID, {
    keywords: [
      'let',
      'const',
      'fn',
      'return',
      'if',
      'else',
      'for',
      'in',
      'while',
      'import',
      'break',
      'continue',
      'and',
      'or',
      'not',
    ],
    constants: ['true', 'false', 'null'],
    builtins: Array.from(CORE_BUILTIN_NAMES),
    stdlibModules: STDLIB_DOCS.map((m) => m.name),
    operators: [
      '=',
      '+=',
      '-=',
      '*=',
      '/=',
      '==',
      '!=',
      '<',
      '<=',
      '>',
      '>=',
      '+',
      '-',
      '*',
      '/',
      '%',
      '&&',
      '||',
      '!',
    ],
    symbols: /[=><!~?:&|+\-*/^%]+/,
    escapes: /\\(?:[abfnrtv\\"']|x[0-9A-Fa-f]{2}|u[0-9A-Fa-f]{4})/,

    tokenizer: {
      root: [
        [/#.*$/, 'comment'],
        [/\/\/.*$/, 'comment'],
        [/\/\*/, 'comment', '@comment'],

        // Function definition name
        [/\b(fn)(\s+)([A-Za-z_][A-Za-z0-9_]*)/, ['keyword', 'white', 'entity.name.function']],

        // Identifiers & keywords
        [
          /[a-zA-Z_]\w*/,
          {
            cases: {
              '@keywords': 'keyword',
              '@constants': 'constant.language',
              '@builtins': 'support.function',
              '@stdlibModules': 'type.identifier',
              '@default': 'identifier',
            },
          },
        ],

        // Whitespace
        [/[ \t\r\n]+/, 'white'],

        // Numbers
        [/\d[\d_]*\.\d[\d_]*/, 'number.float'],
        [/\d[\d_]*/, 'number'],

        // Strings
        [/"([^"\\]|\\.)*$/, 'string.invalid'],
        [/'([^'\\]|\\.)*$/, 'string.invalid'],
        [/"/, 'string', '@string_double'],
        [/'/, 'string', '@string_single'],

        // Delimiters & operators
        [/[{}()\[\]]/, '@brackets'],
        [
          /@symbols/,
          {
            cases: {
              '@operators': 'operator',
              '@default': 'delimiter',
            },
          },
        ],
        [/[:,.]/, 'delimiter'],
      ],
      comment: [
        [/[^\/*]+/, 'comment'],
        [/\*\//, 'comment', '@pop'],
        [/[\/*]/, 'comment'],
      ],
      string_double: [
        [/[^\\"]+/, 'string'],
        [/@escapes/, 'string.escape'],
        [/\\./, 'string.escape.invalid'],
        [/"/, 'string', '@pop'],
      ],
      string_single: [
        [/[^\\']+/, 'string'],
        [/@escapes/, 'string.escape'],
        [/\\./, 'string.escape.invalid'],
        [/'/, 'string', '@pop'],
      ],
    },
  });

  // Themes aligned with BOA Studio iOS-inspired palette
  monaco.editor.defineTheme('boa-light', {
    base: 'vs',
    inherit: true,
    rules: [
      { token: 'keyword', foreground: 'AF52DE', fontStyle: 'bold' },
      { token: 'constant.language', foreground: '007AFF', fontStyle: 'bold' },
      { token: 'support.function', foreground: '007AFF' },
      { token: 'entity.name.function', foreground: '1D4ED8', fontStyle: 'bold' },
      { token: 'type.identifier', foreground: '0284C7', fontStyle: 'bold' },
      { token: 'string', foreground: '15803D' },
      { token: 'number', foreground: 'D97706' },
      { token: 'number.float', foreground: 'D97706' },
      { token: 'comment', foreground: '8E8E93', fontStyle: 'italic' },
      { token: 'operator', foreground: '4B5563' },
      { token: 'identifier', foreground: '1C1C1E' },
    ],
    colors: {
      'editor.background': '#FFFFFF',
      'editor.foreground': '#1C1C1E',
      'editor.lineHighlightBackground': '#F5F7FA',
      'editorLineNumber.foreground': '#AEAEB2',
      'editorLineNumber.activeForeground': '#007AFF',
      'editorCursor.foreground': '#007AFF',
      'editor.selectionBackground': '#007AFF24',
      'editorIndentGuide.background': '#E5E7EB',
      'editorIndentGuide.activeBackground': '#C7C7CC',
    },
  });

  monaco.editor.defineTheme('boa-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'keyword', foreground: 'C084FC', fontStyle: 'bold' },
      { token: 'constant.language', foreground: '38BDF8', fontStyle: 'bold' },
      { token: 'support.function', foreground: '60A5FA' },
      { token: 'entity.name.function', foreground: '93C5FD', fontStyle: 'bold' },
      { token: 'type.identifier', foreground: '32ADE6', fontStyle: 'bold' },
      { token: 'string', foreground: '4ADE80' },
      { token: 'number', foreground: 'FBBF24' },
      { token: 'number.float', foreground: 'FBBF24' },
      { token: 'comment', foreground: '6B7280', fontStyle: 'italic' },
      { token: 'operator', foreground: '9CA3AF' },
      { token: 'identifier', foreground: 'F2F2F7' },
    ],
    colors: {
      'editor.background': '#16161A',
      'editor.foreground': '#F2F2F7',
      'editor.lineHighlightBackground': '#1F1F26',
      'editorLineNumber.foreground': '#52525B',
      'editorLineNumber.activeForeground': '#38BDF8',
      'editorCursor.foreground': '#0A84FF',
      'editor.selectionBackground': '#0A84FF33',
      'editorIndentGuide.background': '#27272A',
      'editorIndentGuide.activeBackground': '#3F3F46',
    },
  });

  // Autocomplete provider grounded in real Boa keywords, builtins & STDLIB_DOCS
  monaco.languages.registerCompletionItemProvider(BOA_LANGUAGE_ID, {
    triggerCharacters: ['.'],
    provideCompletionItems: (model, position) => {
      const word = model.getWordUntilPosition(position);
      const range = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn,
      };

      const linePrefix = model.getValueInRange({
        startLineNumber: position.lineNumber,
        startColumn: 1,
        endLineNumber: position.lineNumber,
        endColumn: position.column,
      });

      const dotMatch = linePrefix.match(/([A-Za-z_][A-Za-z0-9_]*)\.([A-Za-z0-9_]*)$/);
      if (dotMatch) {
        const modName = dotMatch[1];
        const mod = STDLIB_DOCS.find((m) => m.name === modName);
        if (mod) {
          const items: monaco.languages.CompletionItem[] = [
            ...(mod.constants ?? []).map((c) => ({
              label: c.name,
              kind: monaco.languages.CompletionItemKind.Constant,
              insertText: c.name,
              detail: `${c.type} = ${c.value}`,
              documentation: c.description,
              range,
            })),
            ...mod.functions.map((fn) => ({
              label: fn.name,
              kind: monaco.languages.CompletionItemKind.Function,
              insertText: `${fn.name}($0)`,
              insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
              detail: fn.signature,
              documentation: `${fn.description}\n\nExample: ${fn.example}`,
              range,
            })),
          ];
          return { suggestions: items };
        }
      }

      const keywordSnippets: monaco.languages.CompletionItem[] = [
        {
          label: 'fn',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText: 'fn ${1:name}(${2:arg}):\n    ${0:return null}',
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          detail: 'Define a Boa function',
          range,
        },
        {
          label: 'if',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText: 'if ${1:condition}:\n    ${0}',
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          detail: 'Conditional branch',
          range,
        },
        {
          label: 'for',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText: 'for ${1:item} in ${2:range(0, 10)}:\n    ${0}',
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          detail: 'For-in loop',
          range,
        },
        {
          label: 'while',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText: 'while ${1:condition}:\n    ${0}',
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          detail: 'While loop',
          range,
        },
        ...['let', 'const', 'return', 'else', 'import', 'true', 'false', 'null', 'break', 'continue'].map((kw) => ({
          label: kw,
          kind: monaco.languages.CompletionItemKind.Keyword,
          insertText: kw,
          range,
        })),
        ...Array.from(CORE_BUILTIN_NAMES).map((b) => ({
          label: b,
          kind: monaco.languages.CompletionItemKind.Function,
          insertText: `${b}($0)`,
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          detail: 'Boa built-in function',
          range,
        })),
        ...STDLIB_DOCS.map((m) => ({
          label: m.name,
          kind: monaco.languages.CompletionItemKind.Module,
          insertText: m.name,
          detail: `stdlib module (${m.capabilityRequired})`,
          documentation: m.summary,
          range,
        })),
      ];

      return { suggestions: keywordSnippets };
    },
  });

  // Hover provider for Boa stdlib functions and modules
  monaco.languages.registerHoverProvider(BOA_LANGUAGE_ID, {
    provideHover: (model, position) => {
      const word = model.getWordAtPosition(position);
      if (!word) return null;

      const line = model.getLineContent(position.lineNumber);
      const before = line.slice(0, word.startColumn - 1);
      const modPrefixMatch = before.match(/([A-Za-z_][A-Za-z0-9_]*)\.$/);

      if (modPrefixMatch) {
        const mod = STDLIB_DOCS.find((m) => m.name === modPrefixMatch[1]);
        const fn = mod?.functions.find((f) => f.name === word.word);
        if (fn) {
          return {
            contents: [
              { value: `**\`${fn.signature}\`**` },
              { value: fn.description },
              { value: `Capability: \`${fn.capability}\` · Returns: \`${fn.returns}\`` },
              { value: `\`\`\`boa\n${fn.example}\n\`\`\`` },
            ],
          };
        }
        const c = mod?.constants?.find((x) => x.name === word.word);
        if (c) {
          return {
            contents: [
              { value: `**\`${mod!.name}.${c.name}: ${c.type}\`** = \`${c.value}\`` },
              { value: c.description },
            ],
          };
        }
      }

      const mod = STDLIB_DOCS.find((m) => m.name === word.word);
      if (mod) {
        return {
          contents: [
            { value: `**Boa stdlib module \`${mod.name}\`**` },
            { value: mod.summary },
            { value: `Capability: \`${mod.capabilityRequired}\`` },
          ],
        };
      }

      if (CORE_BUILTIN_NAMES.has(word.word)) {
        return {
          contents: [{ value: `**Boa built-in \`${word.word}\`**` }],
        };
      }

      return null;
    },
  });

  // Document Symbol (Outline) provider backed by real Boa AST parser
  monaco.languages.registerDocumentSymbolProvider(BOA_LANGUAGE_ID, {
    provideDocumentSymbols: (model) => {
      const symbols = extractBoaSymbols(model.getValue(), model.uri.path);
      const mapSymbol = (s: BoaSymbolInfo): monaco.languages.DocumentSymbol => ({
        name: s.name,
        detail: s.detail,
        kind:
          s.kind === 'function'
            ? monaco.languages.SymbolKind.Function
            : s.kind === 'constant'
              ? monaco.languages.SymbolKind.Constant
              : s.kind === 'import'
                ? monaco.languages.SymbolKind.Module
                : s.kind === 'parameter'
                  ? monaco.languages.SymbolKind.Variable
                  : monaco.languages.SymbolKind.Variable,
        tags: [],
        range: {
          startLineNumber: Math.max(1, s.line),
          startColumn: Math.max(1, s.column),
          endLineNumber: Math.max(1, s.endLine),
          endColumn: Math.max(1, s.endColumn),
        },
        selectionRange: {
          startLineNumber: Math.max(1, s.line),
          startColumn: Math.max(1, s.column),
          endLineNumber: Math.max(1, s.line),
          endColumn: Math.max(2, s.column + s.name.length),
        },
        children: s.children?.map(mapSymbol),
      });
      return symbols.map(mapSymbol);
    },
  });

  // Go to Definition provider
  monaco.languages.registerDefinitionProvider(BOA_LANGUAGE_ID, {
    provideDefinition: (model, position) => {
      const word = model.getWordAtPosition(position);
      if (!word) return null;
      const def = findBoaSymbolDefinition(model.getValue(), word.word, model.uri.path);
      if (!def) return null;
      return {
        uri: model.uri,
        range: {
          startLineNumber: Math.max(1, def.line),
          startColumn: Math.max(1, def.column),
          endLineNumber: Math.max(1, def.line),
          endColumn: Math.max(2, def.column + def.name.length),
        },
      };
    },
  });

  // Find All References provider
  monaco.languages.registerReferenceProvider(BOA_LANGUAGE_ID, {
    provideReferences: (model, position) => {
      const word = model.getWordAtPosition(position);
      if (!word) return [];
      const refs = findBoaIdentifierReferences(model.getValue(), word.word);
      return refs.map((r) => ({
        uri: model.uri,
        range: {
          startLineNumber: Math.max(1, r.line),
          startColumn: Math.max(1, r.column),
          endLineNumber: Math.max(1, r.endLine),
          endColumn: Math.max(2, r.endColumn),
        },
      }));
    },
  });

  // Code formatting provider
  monaco.languages.registerDocumentFormattingEditProvider(BOA_LANGUAGE_ID, {
    provideDocumentFormattingEdits: (model, options) => {
      const formatted = formatBoaSource(model.getValue(), options.tabSize || 4);
      return [
        {
          range: model.getFullModelRange(),
          text: formatted,
        },
      ];
    },
  });
}
