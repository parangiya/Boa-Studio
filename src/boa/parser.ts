import type {
  ArrayExpr,
  AssignExpr,
  ConstStmt,
  ExprNode,
  FnDeclStmt,
  FnExpr,
  ForInStmt,
  IdentExpr,
  IfStmt,
  ImportStmt,
  IndexExpr,
  LetStmt,
  MapExpr,
  MemberExpr,
  ProgramNode,
  ReturnStmt,
  StmtNode,
  WhileStmt,
} from './ast';
import { lexBoa, type Token, type TokenType } from './lexer';
import type { BoaDiagnostic, SourceSpan } from './types';

export interface ParseResult {
  program: ProgramNode;
  diagnostics: BoaDiagnostic[];
}

class ParseError extends Error {
  token: Token;
  code: string;
  constructor(token: Token, message: string, code = 'E0100') {
    super(message);
    this.token = token;
    this.code = code;
  }
}

export function parseBoa(source: string, file = 'main.boa'): ParseResult {
  const lexed = lexBoa(source, file);
  const tokens = lexed.tokens;
  const diagnostics: BoaDiagnostic[] = [...lexed.diagnostics];

  let current = 0;

  const peek = (offset = 0): Token => tokens[Math.min(current + offset, tokens.length - 1)];
  const previous = (): Token => tokens[Math.max(0, current - 1)];
  const isAtEnd = (): boolean => peek().type === 'EOF';
  const check = (type: TokenType): boolean => !isAtEnd() && peek().type === type;
  const advance = (): Token => {
    if (!isAtEnd()) current++;
    return previous();
  };
  const match = (...types: TokenType[]): boolean => {
    for (const t of types) {
      if (check(t)) {
        advance();
        return true;
      }
    }
    return false;
  };
  const consume = (type: TokenType, message: string, code = 'E0101'): Token => {
    if (check(type)) return advance();
    throw new ParseError(peek(), message, code);
  };
  const skipNewlines = () => {
    while (match('NEWLINE', 'SEMICOLON')) {
      // skip separators
    }
  };

  const spanFrom = (start: SourceSpan, end: SourceSpan): SourceSpan => ({
    line: start.line,
    column: start.column,
    endLine: end.endLine,
    endColumn: end.endColumn,
  });

  const synchronize = () => {
    while (!isAtEnd()) {
      if (previous().type === 'NEWLINE' || previous().type === 'DEDENT') return;
      const t = peek().type;
      if (
        t === 'LET' ||
        t === 'CONST' ||
        t === 'FN' ||
        t === 'RETURN' ||
        t === 'IF' ||
        t === 'FOR' ||
        t === 'WHILE' ||
        t === 'IMPORT'
      ) {
        return;
      }
      advance();
    }
  };

  const parseBlock = (): StmtNode[] => {
    if (match('COLON')) {
      if (match('NEWLINE')) {
        consume('INDENT', 'Expected indented block after ":"', 'E0102');
        const stmts: StmtNode[] = [];
        skipNewlines();
        while (!check('DEDENT') && !isAtEnd()) {
          const stmt = parseStatementSafe();
          if (stmt) stmts.push(stmt);
          skipNewlines();
        }
        consume('DEDENT', 'Expected end of indented block', 'E0103');
        return stmts;
      }
      // Single-line suite after `:`
      const single = parseStatementSafe();
      return single ? [single] : [];
    }

    if (match('LBRACE')) {
      const stmts: StmtNode[] = [];
      while (match('NEWLINE', 'SEMICOLON', 'INDENT', 'DEDENT')) {
        // tolerate formatting tokens inside braces
      }
      while (!check('RBRACE') && !isAtEnd()) {
        const stmt = parseStatementSafe();
        if (stmt) stmts.push(stmt);
        while (match('NEWLINE', 'SEMICOLON', 'INDENT', 'DEDENT')) {
          // skip separators
        }
      }
      consume('RBRACE', 'Expected "}" to close block', 'E0104');
      return stmts;
    }

    throw new ParseError(peek(), 'Expected ":" or "{" to start block', 'E0105');
  };

  const parseParamList = (): string[] => {
    consume('LPAREN', 'Expected "(" before parameter list');
    const params: string[] = [];
    if (!check('RPAREN')) {
      do {
        const paramTok = consume('IDENT', 'Expected parameter name');
        params.push(paramTok.lexeme);
      } while (match('COMMA'));
    }
    consume('RPAREN', 'Expected ")" after parameter list');
    return params;
  };

  const parseLet = (): LetStmt => {
    const start = advance(); // LET
    const nameTok = consume('IDENT', 'Expected variable name after "let"', 'E0106');
    consume('EQ', 'Expected "=" in let binding', 'E0107');
    const init = parseExpression();
    return {
      kind: 'LetStmt',
      name: nameTok.lexeme,
      init,
      span: spanFrom(start.span, init.span),
    };
  };

  const parseConst = (): ConstStmt => {
    const start = advance(); // CONST
    const nameTok = consume('IDENT', 'Expected constant name after "const"', 'E0108');
    consume('EQ', 'Expected "=" in const binding', 'E0109');
    const init = parseExpression();
    return {
      kind: 'ConstStmt',
      name: nameTok.lexeme,
      init,
      span: spanFrom(start.span, init.span),
    };
  };

  const parseFnDecl = (): FnDeclStmt => {
    const start = advance(); // FN
    const nameTok = consume('IDENT', 'Expected function name after "fn"', 'E0110');
    const params = parseParamList();
    const body = parseBlock();
    const endSpan = body.length > 0 ? body[body.length - 1].span : nameTok.span;
    return {
      kind: 'FnDeclStmt',
      name: nameTok.lexeme,
      params,
      body,
      span: spanFrom(start.span, endSpan),
    };
  };

  const parseReturn = (): ReturnStmt => {
    const start = advance(); // RETURN
    let value: ExprNode | null = null;
    if (!check('NEWLINE') && !check('DEDENT') && !check('RBRACE') && !check('SEMICOLON') && !isAtEnd()) {
      value = parseExpression();
    }
    return {
      kind: 'ReturnStmt',
      value,
      span: spanFrom(start.span, value ? value.span : start.span),
    };
  };

  const parseIf = (): IfStmt => {
    const start = advance(); // IF
    const condition = parseExpression();
    const thenBranch = parseBlock();
    let elseBranch: StmtNode[] | null = null;

    // Look ahead past optional newlines for `else`
    let saved = current;
    while (check('NEWLINE')) advance();
    if (match('ELSE')) {
      if (check('IF')) {
        elseBranch = [parseIf()];
      } else {
        elseBranch = parseBlock();
      }
    } else {
      current = saved;
    }

    const endSpan =
      elseBranch && elseBranch.length > 0
        ? elseBranch[elseBranch.length - 1].span
        : thenBranch.length > 0
          ? thenBranch[thenBranch.length - 1].span
          : condition.span;

    return {
      kind: 'IfStmt',
      condition,
      thenBranch,
      elseBranch,
      span: spanFrom(start.span, endSpan),
    };
  };

  const parseWhile = (): WhileStmt => {
    const start = advance(); // WHILE
    const condition = parseExpression();
    const body = parseBlock();
    const endSpan = body.length > 0 ? body[body.length - 1].span : condition.span;
    return {
      kind: 'WhileStmt',
      condition,
      body,
      span: spanFrom(start.span, endSpan),
    };
  };

  const parseFor = (): ForInStmt => {
    const start = advance(); // FOR
    const iterTok = consume('IDENT', 'Expected loop variable name after "for"', 'E0111');
    consume('IN', 'Expected "in" in for loop', 'E0112');
    const iterable = parseExpression();
    const body = parseBlock();
    const endSpan = body.length > 0 ? body[body.length - 1].span : iterable.span;
    return {
      kind: 'ForInStmt',
      iterator: iterTok.lexeme,
      iterable,
      body,
      span: spanFrom(start.span, endSpan),
    };
  };

  const parseImport = (): ImportStmt => {
    const start = advance(); // IMPORT
    let moduleName = '';
    let endTok: Token;
    if (check('STRING')) {
      endTok = advance();
      moduleName = String(endTok.literal ?? '');
    } else {
      endTok = consume('IDENT', 'Expected module name after "import"', 'E0113');
      moduleName = endTok.lexeme;
    }
    return {
      kind: 'ImportStmt',
      moduleName,
      alias: moduleName,
      span: spanFrom(start.span, endTok.span),
    };
  };

  const parseStatement = (): StmtNode => {
    if (check('LET')) return parseLet();
    if (check('CONST')) return parseConst();
    if (check('FN') && peek(1).type === 'IDENT') return parseFnDecl();
    if (check('RETURN')) return parseReturn();
    if (check('IF')) return parseIf();
    if (check('WHILE')) return parseWhile();
    if (check('FOR')) return parseFor();
    if (check('IMPORT')) return parseImport();
    if (match('BREAK')) return { kind: 'BreakStmt', span: previous().span };
    if (match('CONTINUE')) return { kind: 'ContinueStmt', span: previous().span };

    const expr = parseExpression();
    return { kind: 'ExprStmt', expr, span: expr.span };
  };

  const parseStatementSafe = (): StmtNode | null => {
    try {
      const stmt = parseStatement();
      const closedBlock = previous().type === 'DEDENT' || previous().type === 'RBRACE';
      if (
        !closedBlock &&
        !isAtEnd() &&
        !check('NEWLINE') &&
        !check('SEMICOLON') &&
        !check('DEDENT') &&
        !check('RBRACE')
      ) {
        const extra = peek();
        diagnostics.push({
          file,
          line: extra.span.line,
          column: extra.span.column,
          endLine: extra.span.endLine,
          endColumn: extra.span.endColumn,
          severity: 'error',
          code: 'E0114',
          message: `Unexpected token '${extra.lexeme || extra.type}' after statement`,
          stage: 'parser',
        });
        synchronize();
      }
      return stmt;
    } catch (err) {
      if (err instanceof ParseError) {
        diagnostics.push({
          file,
          line: err.token.span.line,
          column: err.token.span.column,
          endLine: err.token.span.endLine,
          endColumn: err.token.span.endColumn,
          severity: 'error',
          code: err.code,
          message: err.message,
          stage: 'parser',
        });
        synchronize();
        return null;
      }
      throw err;
    }
  };

  // Expressions (Pratt / precedence climbing)
  const parseExpression = (): ExprNode => parseAssignment();

  const parseAssignment = (): ExprNode => {
    const expr = parseOr();
    if (match('EQ', 'PLUS_EQ', 'MINUS_EQ', 'STAR_EQ', 'SLASH_EQ')) {
      const opTok = previous();
      const value = parseAssignment();
      if (expr.kind === 'IdentExpr' || expr.kind === 'MemberExpr' || expr.kind === 'IndexExpr') {
        const assign: AssignExpr = {
          kind: 'AssignExpr',
          op: opTok.lexeme as AssignExpr['op'],
          target: expr,
          value,
          span: spanFrom(expr.span, value.span),
        };
        return assign;
      }
      throw new ParseError(opTok, 'Invalid assignment target', 'E0115');
    }
    return expr;
  };

  const parseOr = (): ExprNode => {
    let expr = parseAnd();
    while (match('OROR', 'OR')) {
      const op = previous().lexeme;
      const right = parseAnd();
      expr = {
        kind: 'BinaryExpr',
        op: 'or',
        left: expr,
        right,
        span: spanFrom(expr.span, right.span),
      };
    }
    return expr;
  };

  const parseAnd = (): ExprNode => {
    let expr = parseEquality();
    while (match('ANDAND', 'AND')) {
      const right = parseEquality();
      expr = {
        kind: 'BinaryExpr',
        op: 'and',
        left: expr,
        right,
        span: spanFrom(expr.span, right.span),
      };
    }
    return expr;
  };

  const parseEquality = (): ExprNode => {
    let expr = parseComparison();
    while (match('EQEQ', 'NEQ')) {
      const op = previous().lexeme;
      const right = parseComparison();
      expr = {
        kind: 'BinaryExpr',
        op,
        left: expr,
        right,
        span: spanFrom(expr.span, right.span),
      };
    }
    return expr;
  };

  const parseComparison = (): ExprNode => {
    let expr = parseTerm();
    while (match('LT', 'LTE', 'GT', 'GTE')) {
      const op = previous().lexeme;
      const right = parseTerm();
      expr = {
        kind: 'BinaryExpr',
        op,
        left: expr,
        right,
        span: spanFrom(expr.span, right.span),
      };
    }
    return expr;
  };

  const parseTerm = (): ExprNode => {
    let expr = parseFactor();
    while (match('PLUS', 'MINUS')) {
      const op = previous().lexeme;
      const right = parseFactor();
      expr = {
        kind: 'BinaryExpr',
        op,
        left: expr,
        right,
        span: spanFrom(expr.span, right.span),
      };
    }
    return expr;
  };

  const parseFactor = (): ExprNode => {
    let expr = parseUnary();
    while (match('STAR', 'SLASH', 'PERCENT')) {
      const op = previous().lexeme;
      const right = parseUnary();
      expr = {
        kind: 'BinaryExpr',
        op,
        left: expr,
        right,
        span: spanFrom(expr.span, right.span),
      };
    }
    return expr;
  };

  const parseUnary = (): ExprNode => {
    if (match('BANG', 'NOT', 'MINUS')) {
      const opTok = previous();
      const op = opTok.type === 'NOT' || opTok.type === 'BANG' ? '!' : '-';
      const operand = parseUnary();
      return {
        kind: 'UnaryExpr',
        op,
        operand,
        span: spanFrom(opTok.span, operand.span),
      };
    }
    return parsePostfix();
  };

  const parsePostfix = (): ExprNode => {
    let expr = parsePrimary();
    while (true) {
      if (match('LPAREN')) {
        const args: ExprNode[] = [];
        if (!check('RPAREN')) {
          do {
            args.push(parseExpression());
          } while (match('COMMA'));
        }
        const close = consume('RPAREN', 'Expected ")" after arguments', 'E0116');
        expr = {
          kind: 'CallExpr',
          callee: expr,
          args,
          span: spanFrom(expr.span, close.span),
        };
      } else if (match('DOT')) {
        const prop = consume('IDENT', 'Expected property name after "."', 'E0117');
        const mem: MemberExpr = {
          kind: 'MemberExpr',
          object: expr,
          property: prop.lexeme,
          span: spanFrom(expr.span, prop.span),
        };
        expr = mem;
      } else if (match('LBRACKET')) {
        const index = parseExpression();
        const close = consume('RBRACKET', 'Expected "]" after index', 'E0118');
        const idx: IndexExpr = {
          kind: 'IndexExpr',
          object: expr,
          index,
          span: spanFrom(expr.span, close.span),
        };
        expr = idx;
      } else {
        break;
      }
    }
    return expr;
  };

  const parsePrimary = (): ExprNode => {
    if (match('NUMBER', 'STRING', 'TRUE', 'FALSE', 'NULL')) {
      const tok = previous();
      return {
        kind: 'LiteralExpr',
        value: tok.literal ?? null,
        span: tok.span,
      };
    }

    if (match('IDENT')) {
      const tok = previous();
      const ident: IdentExpr = {
        kind: 'IdentExpr',
        name: tok.lexeme,
        span: tok.span,
      };
      return ident;
    }

    if (match('FN')) {
      const start = previous();
      const params = parseParamList();
      const body = parseBlock();
      const endSpan = body.length > 0 ? body[body.length - 1].span : start.span;
      const fnExpr: FnExpr = {
        kind: 'FnExpr',
        params,
        body,
        span: spanFrom(start.span, endSpan),
      };
      return fnExpr;
    }

    if (match('LPAREN')) {
      const expr = parseExpression();
      consume('RPAREN', 'Expected ")" after expression', 'E0119');
      return expr;
    }

    if (match('LBRACKET')) {
      const start = previous();
      const elements: ExprNode[] = [];
      if (!check('RBRACKET')) {
        do {
          if (check('RBRACKET')) break;
          elements.push(parseExpression());
        } while (match('COMMA'));
      }
      const close = consume('RBRACKET', 'Expected "]" to close array literal', 'E0120');
      const arr: ArrayExpr = {
        kind: 'ArrayExpr',
        elements,
        span: spanFrom(start.span, close.span),
      };
      return arr;
    }

    if (match('LBRACE')) {
      const start = previous();
      const entries: Array<{ key: string; value: ExprNode }> = [];
      if (!check('RBRACE')) {
        do {
          if (check('RBRACE')) break;
          let key = '';
          if (check('STRING')) {
            key = String(advance().literal ?? '');
          } else {
            key = consume('IDENT', 'Expected map key identifier or string', 'E0121').lexeme;
          }
          consume('COLON', 'Expected ":" after map key', 'E0122');
          const value = parseExpression();
          entries.push({ key, value });
        } while (match('COMMA'));
      }
      const close = consume('RBRACE', 'Expected "}" to close map literal', 'E0123');
      const map: MapExpr = {
        kind: 'MapExpr',
        entries,
        span: spanFrom(start.span, close.span),
      };
      return map;
    }

    throw new ParseError(peek(), `Unexpected token '${peek().lexeme || peek().type}'`, 'E0124');
  };

  const body: StmtNode[] = [];
  skipNewlines();
  while (!isAtEnd()) {
    if (check('DEDENT')) {
      advance();
      skipNewlines();
      continue;
    }
    const stmt = parseStatementSafe();
    if (stmt) body.push(stmt);
    skipNewlines();
  }

  return {
    program: { kind: 'Program', body },
    diagnostics,
  };
}
