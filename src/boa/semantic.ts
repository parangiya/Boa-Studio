import type { ExprNode, ProgramNode, StmtNode } from './ast';
import { CORE_BUILTIN_NAMES, STDLIB_MODULE_NAMES } from './stdlib';
import type { BoaDiagnostic, SourceSpan } from './types';

interface SymbolEntry {
  name: string;
  kind: 'let' | 'const' | 'fn' | 'param' | 'import';
  span: SourceSpan;
  used: boolean;
}

export function analyzeBoaSemantics(
  program: ProgramNode,
  file = 'main.boa',
  predefinedNames: string[] = []
): BoaDiagnostic[] {
  const diagnostics: BoaDiagnostic[] = [];
  const scopes: Array<Map<string, SymbolEntry>> = [new Map()];

  const pushDiag = (
    span: SourceSpan,
    severity: BoaDiagnostic['severity'],
    code: string,
    message: string
  ) => {
    diagnostics.push({
      file,
      line: span.line,
      column: span.column,
      endLine: span.endLine,
      endColumn: span.endColumn,
      severity,
      code,
      message,
      stage: 'semantic',
    });
  };

  for (const name of CORE_BUILTIN_NAMES) {
    scopes[0].set(name, {
      name,
      kind: 'const',
      span: { line: 1, column: 1, endLine: 1, endColumn: 1 },
      used: true,
    });
  }
  for (const name of predefinedNames) {
    scopes[0].set(name, {
      name,
      kind: 'let',
      span: { line: 1, column: 1, endLine: 1, endColumn: 1 },
      used: true,
    });
  }

  let fnDepth = 0;
  let loopDepth = 0;

  const currentScope = () => scopes[scopes.length - 1];

  const lookup = (name: string): SymbolEntry | null => {
    for (let i = scopes.length - 1; i >= 0; i--) {
      const hit = scopes[i].get(name);
      if (hit) return hit;
    }
    return null;
  };

  const declare = (name: string, kind: SymbolEntry['kind'], span: SourceSpan) => {
    const scope = currentScope();
    if (scope.has(name) && !CORE_BUILTIN_NAMES.has(name) && !predefinedNames.includes(name)) {
      pushDiag(span, 'error', 'E0201', `Identifier '${name}' is already declared in this scope`);
      return;
    }
    scope.set(name, { name, kind, span, used: kind === 'fn' || kind === 'param' });
  };

  const enterScope = () => scopes.push(new Map());
  const exitScope = () => {
    const popped = scopes.pop();
    if (!popped) return;
    for (const sym of popped.values()) {
      if (!sym.used && !sym.name.startsWith('_') && (sym.kind === 'let' || sym.kind === 'const')) {
        pushDiag(sym.span, 'warning', 'W0201', `Unused variable '${sym.name}'`);
      }
    }
  };

  // Pre-hoist top-level function declarations for mutual recursion
  const hoistFunctions = (stmts: StmtNode[]) => {
    for (const s of stmts) {
      if (s.kind === 'FnDeclStmt') {
        declare(s.name, 'fn', s.span);
      }
    }
  };

  const checkExpr = (expr: ExprNode) => {
    switch (expr.kind) {
      case 'LiteralExpr':
        return;
      case 'IdentExpr': {
        const sym = lookup(expr.name);
        if (!sym) {
          pushDiag(expr.span, 'error', 'E0202', `Undeclared identifier '${expr.name}'`);
        } else {
          sym.used = true;
        }
        return;
      }
      case 'BinaryExpr':
        checkExpr(expr.left);
        checkExpr(expr.right);
        return;
      case 'UnaryExpr':
        checkExpr(expr.operand);
        return;
      case 'AssignExpr': {
        if (expr.target.kind === 'IdentExpr') {
          const sym = lookup(expr.target.name);
          if (!sym) {
            pushDiag(expr.target.span, 'error', 'E0202', `Cannot assign to undeclared variable '${expr.target.name}'`);
          } else {
            sym.used = true;
            if (sym.kind === 'const' || sym.kind === 'import') {
              pushDiag(expr.span, 'error', 'E0203', `Cannot reassign immutable ${sym.kind} '${expr.target.name}'`);
            }
          }
        } else {
          checkExpr(expr.target);
        }
        checkExpr(expr.value);
        return;
      }
      case 'CallExpr':
        checkExpr(expr.callee);
        for (const a of expr.args) checkExpr(a);
        return;
      case 'MemberExpr':
        checkExpr(expr.object);
        return;
      case 'IndexExpr':
        checkExpr(expr.object);
        checkExpr(expr.index);
        return;
      case 'ArrayExpr':
        for (const el of expr.elements) checkExpr(el);
        return;
      case 'MapExpr':
        for (const entry of expr.entries) checkExpr(entry.value);
        return;
      case 'FnExpr':
        fnDepth++;
        enterScope();
        for (const p of expr.params) {
          declare(p, 'param', expr.span);
        }
        checkBlock(expr.body, false);
        exitScope();
        fnDepth--;
        return;
    }
  };

  const checkBlock = (stmts: StmtNode[], hoist = true) => {
    if (hoist) hoistFunctions(stmts);
    for (const stmt of stmts) {
      checkStmt(stmt);
    }
  };

  const checkStmt = (stmt: StmtNode) => {
    switch (stmt.kind) {
      case 'LetStmt':
        checkExpr(stmt.init);
        declare(stmt.name, 'let', stmt.span);
        return;
      case 'ConstStmt':
        checkExpr(stmt.init);
        declare(stmt.name, 'const', stmt.span);
        return;
      case 'FnDeclStmt':
        if (!currentScope().has(stmt.name)) {
          declare(stmt.name, 'fn', stmt.span);
        }
        fnDepth++;
        enterScope();
        for (const p of stmt.params) {
          declare(p, 'param', stmt.span);
        }
        checkBlock(stmt.body, true);
        exitScope();
        fnDepth--;
        return;
      case 'ReturnStmt':
        if (fnDepth === 0) {
          pushDiag(stmt.span, 'error', 'E0204', `'return' statement is only valid inside a function`);
        }
        if (stmt.value) checkExpr(stmt.value);
        return;
      case 'IfStmt':
        checkExpr(stmt.condition);
        enterScope();
        checkBlock(stmt.thenBranch, true);
        exitScope();
        if (stmt.elseBranch) {
          enterScope();
          checkBlock(stmt.elseBranch, true);
          exitScope();
        }
        return;
      case 'WhileStmt':
        checkExpr(stmt.condition);
        loopDepth++;
        enterScope();
        checkBlock(stmt.body, true);
        exitScope();
        loopDepth--;
        return;
      case 'ForInStmt':
        checkExpr(stmt.iterable);
        loopDepth++;
        enterScope();
        declare(stmt.iterator, 'param', stmt.span);
        checkBlock(stmt.body, true);
        exitScope();
        loopDepth--;
        return;
      case 'ImportStmt':
        if (!STDLIB_MODULE_NAMES.has(stmt.moduleName)) {
          pushDiag(stmt.span, 'error', 'E0205', `Unknown Boa standard library module '${stmt.moduleName}'`);
        }
        declare(stmt.alias, 'import', stmt.span);
        return;
      case 'BreakStmt':
        if (loopDepth === 0) {
          pushDiag(stmt.span, 'error', 'E0206', `'break' statement is only valid inside a loop`);
        }
        return;
      case 'ContinueStmt':
        if (loopDepth === 0) {
          pushDiag(stmt.span, 'error', 'E0207', `'continue' statement is only valid inside a loop`);
        }
        return;
      case 'ExprStmt':
        checkExpr(stmt.expr);
        return;
    }
  };

  hoistFunctions(program.body);
  for (const stmt of program.body) {
    checkStmt(stmt);
  }

  return diagnostics;
}
