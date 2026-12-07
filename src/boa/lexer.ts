import type { BoaDiagnostic, SourceSpan } from './types';

export type TokenType =
  | 'LET'
  | 'CONST'
  | 'FN'
  | 'RETURN'
  | 'IF'
  | 'ELSE'
  | 'FOR'
  | 'IN'
  | 'WHILE'
  | 'IMPORT'
  | 'TRUE'
  | 'FALSE'
  | 'NULL'
  | 'BREAK'
  | 'CONTINUE'
  | 'AND'
  | 'OR'
  | 'NOT'
  | 'IDENT'
  | 'NUMBER'
  | 'STRING'
  | 'PLUS'
  | 'MINUS'
  | 'STAR'
  | 'SLASH'
  | 'PERCENT'
  | 'EQ'
  | 'EQEQ'
  | 'NEQ'
  | 'LT'
  | 'LTE'
  | 'GT'
  | 'GTE'
  | 'ANDAND'
  | 'OROR'
  | 'BANG'
  | 'PLUS_EQ'
  | 'MINUS_EQ'
  | 'STAR_EQ'
  | 'SLASH_EQ'
  | 'LPAREN'
  | 'RPAREN'
  | 'LBRACE'
  | 'RBRACE'
  | 'LBRACKET'
  | 'RBRACKET'
  | 'COLON'
  | 'COMMA'
  | 'DOT'
  | 'SEMICOLON'
  | 'NEWLINE'
  | 'INDENT'
  | 'DEDENT'
  | 'EOF';

export interface Token {
  type: TokenType;
  lexeme: string;
  literal?: number | string | boolean | null;
  span: SourceSpan;
}

export const BOA_KEYWORDS: Record<string, TokenType> = {
  let: 'LET',
  const: 'CONST',
  fn: 'FN',
  return: 'RETURN',
  if: 'IF',
  else: 'ELSE',
  for: 'FOR',
  in: 'IN',
  while: 'WHILE',
  import: 'IMPORT',
  true: 'TRUE',
  false: 'FALSE',
  null: 'NULL',
  break: 'BREAK',
  continue: 'CONTINUE',
  and: 'AND',
  or: 'OR',
  not: 'NOT',
};

export interface LexResult {
  tokens: Token[];
  diagnostics: BoaDiagnostic[];
}

export function lexBoa(source: string, file = 'main.boa'): LexResult {
  const tokens: Token[] = [];
  const diagnostics: BoaDiagnostic[] = [];
  const indentStack: number[] = [0];

  const lines = source.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  let parenDepth = 0;
  let inBlockComment = false;

  const pushToken = (
    type: TokenType,
    lexeme: string,
    line: number,
    col: number,
    endCol: number,
    literal?: number | string | boolean | null
  ) => {
    tokens.push({
      type,
      lexeme,
      literal,
      span: { line, column: col, endLine: line, endColumn: endCol },
    });
  };

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const rawLine = lines[lineIdx];
    const lineNum = lineIdx + 1;
    let i = 0;

    // Handle active block comment across lines
    if (inBlockComment) {
      const closeIdx = rawLine.indexOf('*/');
      if (closeIdx === -1) {
        continue;
      }
      i = closeIdx + 2;
      inBlockComment = false;
    }

    // Measure leading indentation if at start of line and not inside () [] {}
    if (i === 0 && parenDepth === 0) {
      let indent = 0;
      let j = 0;
      while (j < rawLine.length && (rawLine[j] === ' ' || rawLine[j] === '\t')) {
        indent += rawLine[j] === '\t' ? 4 : 1;
        j++;
      }

      // Skip blank lines or comment-only lines from indentation tracking
      const rest = rawLine.slice(j);
      if (
        rest.length === 0 ||
        rest.startsWith('#') ||
        rest.startsWith('//')
      ) {
        continue;
      }

      if (rest.startsWith('/*')) {
        // Check if entire line is block comment
        const endComment = rest.indexOf('*/', 2);
        if (endComment === -1) {
          inBlockComment = true;
          continue;
        }
        if (rest.slice(endComment + 2).trim().length === 0) {
          continue;
        }
      }

      i = j;
      const topIndent = indentStack[indentStack.length - 1];
      if (indent > topIndent) {
        indentStack.push(indent);
        pushToken('INDENT', '', lineNum, 1, j + 1);
      } else if (indent < topIndent) {
        while (indentStack.length > 1 && indentStack[indentStack.length - 1] > indent) {
          indentStack.pop();
          pushToken('DEDENT', '', lineNum, 1, j + 1);
        }
        if (indentStack[indentStack.length - 1] !== indent) {
          diagnostics.push({
            file,
            line: lineNum,
            column: 1,
            endLine: lineNum,
            endColumn: j + 1,
            severity: 'error',
            code: 'E0003',
            message: `Inconsistent indentation (expected ${indentStack[indentStack.length - 1]} spaces, found ${indent})`,
            stage: 'lexer',
          });
        }
      }
    }

    let emittedLineToken = false;

    while (i < rawLine.length) {
      const ch = rawLine[i];
      const col = i + 1;

      if (ch === ' ' || ch === '\t') {
        i++;
        continue;
      }

      // Line comments
      if (ch === '#' || (ch === '/' && rawLine[i + 1] === '/')) {
        break;
      }

      // Block comment
      if (ch === '/' && rawLine[i + 1] === '*') {
        const closeIdx = rawLine.indexOf('*/', i + 2);
        if (closeIdx === -1) {
          inBlockComment = true;
          break;
        }
        i = closeIdx + 2;
        continue;
      }

      emittedLineToken = true;

      // Strings
      if (ch === '"' || ch === "'") {
        const quote = ch;
        let value = '';
        let k = i + 1;
        let closed = false;
        while (k < rawLine.length) {
          const c = rawLine[k];
          if (c === '\\') {
            const next = rawLine[k + 1];
            if (next === 'n') value += '\n';
            else if (next === 't') value += '\t';
            else if (next === 'r') value += '\r';
            else if (next === '\\') value += '\\';
            else if (next === quote) value += quote;
            else if (next !== undefined) value += next;
            k += 2;
            continue;
          }
          if (c === quote) {
            closed = true;
            k++;
            break;
          }
          value += c;
          k++;
        }
        if (!closed) {
          diagnostics.push({
            file,
            line: lineNum,
            column: col,
            endLine: lineNum,
            endColumn: rawLine.length + 1,
            severity: 'error',
            code: 'E0001',
            message: 'Unterminated string literal',
            stage: 'lexer',
          });
        }
        pushToken('STRING', rawLine.slice(i, k), lineNum, col, k + 1, value);
        i = k;
        continue;
      }

      // Numbers
      if (/[0-9]/.test(ch)) {
        let k = i;
        let seenDot = false;
        while (k < rawLine.length) {
          const c = rawLine[k];
          if (/[0-9_]/.test(c)) {
            k++;
          } else if (c === '.' && !seenDot && /[0-9]/.test(rawLine[k + 1] ?? '')) {
            seenDot = true;
            k++;
          } else {
            break;
          }
        }
        const lexeme = rawLine.slice(i, k);
        const numeric = Number(lexeme.replace(/_/g, ''));
        pushToken('NUMBER', lexeme, lineNum, col, k + 1, numeric);
        i = k;
        continue;
      }

      // Identifiers & Keywords
      if (/[A-Za-z_]/.test(ch)) {
        let k = i + 1;
        while (k < rawLine.length && /[A-Za-z0-9_]/.test(rawLine[k])) {
          k++;
        }
        const lexeme = rawLine.slice(i, k);
        const kw = BOA_KEYWORDS[lexeme];
        if (kw === 'TRUE') {
          pushToken(kw, lexeme, lineNum, col, k + 1, true);
        } else if (kw === 'FALSE') {
          pushToken(kw, lexeme, lineNum, col, k + 1, false);
        } else if (kw === 'NULL') {
          pushToken(kw, lexeme, lineNum, col, k + 1, null);
        } else {
          pushToken(kw ?? 'IDENT', lexeme, lineNum, col, k + 1);
        }
        i = k;
        continue;
      }

      // Two-char operators
      const two = rawLine.slice(i, i + 2);
      const twoMap: Record<string, TokenType> = {
        '==': 'EQEQ',
        '!=': 'NEQ',
        '<=': 'LTE',
        '>=': 'GTE',
        '&&': 'ANDAND',
        '||': 'OROR',
        '+=': 'PLUS_EQ',
        '-=': 'MINUS_EQ',
        '*=': 'STAR_EQ',
        '/=': 'SLASH_EQ',
      };
      if (twoMap[two]) {
        pushToken(twoMap[two], two, lineNum, col, col + 2);
        i += 2;
        continue;
      }

      // Single-char punctuation / operators
      const oneMap: Record<string, TokenType> = {
        '+': 'PLUS',
        '-': 'MINUS',
        '*': 'STAR',
        '/': 'SLASH',
        '%': 'PERCENT',
        '=': 'EQ',
        '<': 'LT',
        '>': 'GT',
        '!': 'BANG',
        '(': 'LPAREN',
        ')': 'RPAREN',
        '{': 'LBRACE',
        '}': 'RBRACE',
        '[': 'LBRACKET',
        ']': 'RBRACKET',
        ':': 'COLON',
        ',': 'COMMA',
        '.': 'DOT',
        ';': 'SEMICOLON',
      };
      if (oneMap[ch]) {
        if (ch === '(' || ch === '[' || ch === '{') parenDepth++;
        if ((ch === ')' || ch === ']' || ch === '}') && parenDepth > 0) parenDepth--;
        pushToken(oneMap[ch], ch, lineNum, col, col + 1);
        i++;
        continue;
      }

      diagnostics.push({
        file,
        line: lineNum,
        column: col,
        endLine: lineNum,
        endColumn: col + 1,
        severity: 'error',
        code: 'E0002',
        message: `Unexpected character '${ch}'`,
        stage: 'lexer',
      });
      i++;
    }

    if (emittedLineToken && parenDepth === 0) {
      pushToken('NEWLINE', '\\n', lineNum, rawLine.length + 1, rawLine.length + 1);
    }
  }

  if (inBlockComment) {
    diagnostics.push({
      file,
      line: lines.length,
      column: 1,
      endLine: lines.length,
      endColumn: 1,
      severity: 'error',
      code: 'E0004',
      message: 'Unterminated block comment /* ... */',
      stage: 'lexer',
    });
  }

  const eofLine = lines.length;
  const eofCol = (lines[lines.length - 1]?.length ?? 0) + 1;
  while (indentStack.length > 1) {
    indentStack.pop();
    pushToken('DEDENT', '', eofLine, eofCol, eofCol);
  }
  pushToken('EOF', '', eofLine, eofCol, eofCol);

  return { tokens, diagnostics };
}
