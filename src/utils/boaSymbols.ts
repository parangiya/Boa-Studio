import { lexBoa } from '../boa/lexer';
import { parseBoa } from '../boa/parser';
import type { StmtNode } from '../boa/ast';
import type { BoaSymbolInfo } from '../types/ide';

function collectStmtSymbols(stmts: StmtNode[]): BoaSymbolInfo[] {
  const symbols: BoaSymbolInfo[] = [];
  for (const stmt of stmts) {
    if (stmt.kind === 'FnDeclStmt') {
      const children: BoaSymbolInfo[] = [
        ...stmt.params.map((p) => ({
          name: p,
          kind: 'parameter' as const,
          detail: 'param',
          line: stmt.span.line,
          column: stmt.span.column,
          endLine: stmt.span.line,
          endColumn: stmt.span.column + p.length,
        })),
        ...collectStmtSymbols(stmt.body),
      ];
      symbols.push({
        name: stmt.name,
        kind: 'function',
        detail: `fn(${stmt.params.join(', ')})`,
        line: stmt.span.line,
        column: stmt.span.column,
        endLine: stmt.span.endLine,
        endColumn: stmt.span.endColumn,
        children,
      });
    } else if (stmt.kind === 'LetStmt') {
      symbols.push({
        name: stmt.name,
        kind: 'variable',
        detail: 'let',
        line: stmt.span.line,
        column: stmt.span.column,
        endLine: stmt.span.endLine,
        endColumn: stmt.span.endColumn,
      });
    } else if (stmt.kind === 'ConstStmt') {
      symbols.push({
        name: stmt.name,
        kind: 'constant',
        detail: 'const',
        line: stmt.span.line,
        column: stmt.span.column,
        endLine: stmt.span.endLine,
        endColumn: stmt.span.endColumn,
      });
    } else if (stmt.kind === 'ImportStmt') {
      symbols.push({
        name: stmt.alias,
        kind: 'import',
        detail: `import ${stmt.moduleName}`,
        line: stmt.span.line,
        column: stmt.span.column,
        endLine: stmt.span.endLine,
        endColumn: stmt.span.endColumn,
      });
    }
  }
  return symbols;
}

export function extractBoaSymbols(source: string, file = 'main.boa'): BoaSymbolInfo[] {
  const parsed = parseBoa(source, file);
  return collectStmtSymbols(parsed.program.body);
}

export function findBoaSymbolDefinition(
  source: string,
  symbolName: string,
  file = 'main.boa'
): BoaSymbolInfo | null {
  const top = extractBoaSymbols(source, file);
  const queue = [...top];
  while (queue.length > 0) {
    const item = queue.shift()!;
    if (item.name === symbolName) return item;
    if (item.children) queue.push(...item.children);
  }
  return null;
}

export function findBoaIdentifierReferences(
  source: string,
  symbolName: string
): Array<{ line: number; column: number; endLine: number; endColumn: number }> {
  const lexed = lexBoa(source);
  const refs: Array<{ line: number; column: number; endLine: number; endColumn: number }> = [];
  for (const tok of lexed.tokens) {
    if (tok.type === 'IDENT' && tok.lexeme === symbolName) {
      refs.push({
        line: tok.span.line,
        column: tok.span.column,
        endLine: tok.span.endLine,
        endColumn: tok.span.endColumn,
      });
    }
  }
  return refs;
}

export function formatBoaSource(source: string, tabSize: number = 4): string {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const formatted: string[] = [];
  let blankRun = 0;

  for (let i = 0; i < lines.length; i++) {
    const trimmedRight = lines[i].replace(/[ \t]+$/g, '');
    if (trimmedRight === '') {
      blankRun++;
      if (blankRun <= 2 && formatted.length > 0) {
        formatted.push('');
      }
      continue;
    }
    blankRun = 0;

    // Normalize leading tabs to spaces matching project tabSize
    const leadingMatch = trimmedRight.match(/^([ \t]*)(.*)$/);
    if (!leadingMatch) {
      formatted.push(trimmedRight);
      continue;
    }
    const rawIndent = leadingMatch[1];
    const body = leadingMatch[2];
    let spaceCount = 0;
    for (const ch of rawIndent) {
      spaceCount += ch === '\t' ? tabSize : 1;
    }
    // Snap slightly misaligned spaces to nearest indent step if not a continuation line
    const snapped = Math.round(spaceCount / tabSize) * tabSize;
    formatted.push(`${' '.repeat(snapped)}${body}`);
  }

  while (formatted.length > 0 && formatted[formatted.length - 1] === '') {
    formatted.pop();
  }
  return formatted.length > 0 ? `${formatted.join('\n')}\n` : '';
}
