import type { SourceSpan } from './types';

export interface ProgramNode {
  kind: 'Program';
  body: StmtNode[];
}

export type StmtNode =
  | LetStmt
  | ConstStmt
  | FnDeclStmt
  | ReturnStmt
  | IfStmt
  | WhileStmt
  | ForInStmt
  | ImportStmt
  | BreakStmt
  | ContinueStmt
  | ExprStmt;

export interface LetStmt {
  kind: 'LetStmt';
  name: string;
  init: ExprNode;
  span: SourceSpan;
}

export interface ConstStmt {
  kind: 'ConstStmt';
  name: string;
  init: ExprNode;
  span: SourceSpan;
}

export interface FnDeclStmt {
  kind: 'FnDeclStmt';
  name: string;
  params: string[];
  body: StmtNode[];
  span: SourceSpan;
}

export interface ReturnStmt {
  kind: 'ReturnStmt';
  value: ExprNode | null;
  span: SourceSpan;
}

export interface IfStmt {
  kind: 'IfStmt';
  condition: ExprNode;
  thenBranch: StmtNode[];
  elseBranch: StmtNode[] | null;
  span: SourceSpan;
}

export interface WhileStmt {
  kind: 'WhileStmt';
  condition: ExprNode;
  body: StmtNode[];
  span: SourceSpan;
}

export interface ForInStmt {
  kind: 'ForInStmt';
  iterator: string;
  iterable: ExprNode;
  body: StmtNode[];
  span: SourceSpan;
}

export interface ImportStmt {
  kind: 'ImportStmt';
  moduleName: string;
  alias: string;
  span: SourceSpan;
}

export interface BreakStmt {
  kind: 'BreakStmt';
  span: SourceSpan;
}

export interface ContinueStmt {
  kind: 'ContinueStmt';
  span: SourceSpan;
}

export interface ExprStmt {
  kind: 'ExprStmt';
  expr: ExprNode;
  span: SourceSpan;
}

export type ExprNode =
  | LiteralExpr
  | IdentExpr
  | BinaryExpr
  | UnaryExpr
  | AssignExpr
  | CallExpr
  | MemberExpr
  | IndexExpr
  | ArrayExpr
  | MapExpr
  | FnExpr;

export interface LiteralExpr {
  kind: 'LiteralExpr';
  value: number | string | boolean | null;
  span: SourceSpan;
}

export interface IdentExpr {
  kind: 'IdentExpr';
  name: string;
  span: SourceSpan;
}

export interface BinaryExpr {
  kind: 'BinaryExpr';
  op: string;
  left: ExprNode;
  right: ExprNode;
  span: SourceSpan;
}

export interface UnaryExpr {
  kind: 'UnaryExpr';
  op: string;
  operand: ExprNode;
  span: SourceSpan;
}

export interface AssignExpr {
  kind: 'AssignExpr';
  op: '=' | '+=' | '-=' | '*=' | '/=';
  target: IdentExpr | MemberExpr | IndexExpr;
  value: ExprNode;
  span: SourceSpan;
}

export interface CallExpr {
  kind: 'CallExpr';
  callee: ExprNode;
  args: ExprNode[];
  span: SourceSpan;
}

export interface MemberExpr {
  kind: 'MemberExpr';
  object: ExprNode;
  property: string;
  span: SourceSpan;
}

export interface IndexExpr {
  kind: 'IndexExpr';
  object: ExprNode;
  index: ExprNode;
  span: SourceSpan;
}

export interface ArrayExpr {
  kind: 'ArrayExpr';
  elements: ExprNode[];
  span: SourceSpan;
}

export interface MapExpr {
  kind: 'MapExpr';
  entries: Array<{ key: string; value: ExprNode }>;
  span: SourceSpan;
}

export interface FnExpr {
  kind: 'FnExpr';
  params: string[];
  body: StmtNode[];
  span: SourceSpan;
}
