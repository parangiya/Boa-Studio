import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as monaco from 'monaco-editor';
import editorWorker from 'monaco-editor/editor/editor.worker.js?worker';
import { BOA_LANGUAGE_ID, registerBoaLanguageSupport } from '../editor/boaLanguage';
import type { BoaDiagnostic, IdeSettings } from '../types/ide';

// Configure local Vite worker for Monaco so zero external CDN calls occur
if (typeof self !== 'undefined' && !(self as unknown as { MonacoEnvironment?: unknown }).MonacoEnvironment) {
  (self as unknown as { MonacoEnvironment: monaco.Environment }).MonacoEnvironment = {
    getWorker() {
      return new editorWorker();
    },
  };
}

export interface EditorActionHandle {
  undo: () => void;
  redo: () => void;
  find: () => void;
  replace: () => void;
  format: () => void;
  selectAll: () => void;
  toggleComment: () => void;
  gotoLine: () => void;
  focus: () => void;
}

interface MonacoBoaEditorProps {
  filePath: string;
  value: string;
  readOnly?: boolean;
  theme: 'light' | 'dark';
  settings: IdeSettings;
  diagnostics: BoaDiagnostic[];
  revealLine?: { file: string; line: number; seq: number } | null;
  onChange: (nextValue: string) => void;
  onCursorChange?: (line: number, column: number) => void;
  onSaveShortcut?: () => void;
  onFocusPane?: () => void;
}

export const MonacoBoaEditor = forwardRef<EditorActionHandle, MonacoBoaEditorProps>(
  function MonacoBoaEditor(
    {
      filePath,
      value,
      readOnly = false,
      theme,
      settings,
      diagnostics,
      revealLine,
      onChange,
      onCursorChange,
      onSaveShortcut,
      onFocusPane,
    },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
    const onChangeRef = useRef(onChange);
    const onCursorRef = useRef(onCursorChange);
    const onSaveRef = useRef(onSaveShortcut);
    const onFocusPaneRef = useRef(onFocusPane);
    const suppressChangeRef = useRef(false);

    onChangeRef.current = onChange;
    onCursorRef.current = onCursorChange;
    onSaveRef.current = onSaveShortcut;
    onFocusPaneRef.current = onFocusPane;

    useImperativeHandle(ref, () => ({
      undo: () => {
        editorRef.current?.focus();
        editorRef.current?.trigger('menu', 'undo', null);
      },
      redo: () => {
        editorRef.current?.focus();
        editorRef.current?.trigger('menu', 'redo', null);
      },
      find: () => {
        editorRef.current?.focus();
        void editorRef.current?.getAction('actions.find')?.run();
      },
      replace: () => {
        editorRef.current?.focus();
        void editorRef.current?.getAction('editor.action.startFindReplaceAction')?.run();
      },
      format: () => {
        editorRef.current?.focus();
        void editorRef.current?.getAction('editor.action.formatDocument')?.run();
      },
      selectAll: () => {
        editorRef.current?.focus();
        const model = editorRef.current?.getModel();
        if (model) editorRef.current?.setSelection(model.getFullModelRange());
      },
      toggleComment: () => {
        editorRef.current?.focus();
        void editorRef.current?.getAction('editor.action.commentLine')?.run();
      },
      gotoLine: () => {
        editorRef.current?.focus();
        void editorRef.current?.getAction('editor.action.gotoLine')?.run();
      },
      focus: () => {
        editorRef.current?.focus();
      },
    }));

    // Mount Monaco editor once
    useEffect(() => {
      registerBoaLanguageSupport();
      if (!containerRef.current) return;

      const editor = monaco.editor.create(containerRef.current, {
        value,
        language: filePath.endsWith('.boa') ? BOA_LANGUAGE_ID : 'ini',
        theme: theme === 'dark' ? 'boa-dark' : 'boa-light',
        readOnly,
        automaticLayout: true,
        fontSize: settings.fontSize,
        fontFamily: `'${settings.fontFamily}', ui-monospace, monospace`,
        fontLigatures: true,
        tabSize: settings.tabSize,
        insertSpaces: true,
        autoIndent: settings.autoIndent ? 'full' : 'none',
        wordWrap: settings.wordWrap,
        minimap: { enabled: settings.minimap },
        folding: true,
        matchBrackets: 'always',
        multiCursorModifier: 'alt',
        scrollBeyondLastLine: false,
        padding: { top: 12, bottom: 12 },
        lineNumbersMinChars: 4,
        renderLineHighlight: 'all',
        smoothScrolling: true,
      });

      editorRef.current = editor;

      const subChange = editor.onDidChangeModelContent(() => {
        if (suppressChangeRef.current) return;
        onChangeRef.current(editor.getValue());
      });

      const subCursor = editor.onDidChangeCursorPosition((e) => {
        onCursorRef.current?.(e.position.lineNumber, e.position.column);
      });

      const subFocus = editor.onDidFocusEditorWidget(() => {
        onFocusPaneRef.current?.();
      });

      editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
        onSaveRef.current?.();
      });

      return () => {
        subChange.dispose();
        subCursor.dispose();
        subFocus.dispose();
        editor.dispose();
        editorRef.current = null;
      };
    }, []);

    // Switch or sync model when active filePath or external content changes
    useEffect(() => {
      const editor = editorRef.current;
      if (!editor) return;

      const uri = monaco.Uri.parse(`boa://workspace/${filePath}`);
      let model = monaco.editor.getModel(uri);
      const lang = filePath.endsWith('.boa') ? BOA_LANGUAGE_ID : filePath.endsWith('.json') ? 'json' : 'ini';

      if (!model) {
        model = monaco.editor.createModel(value, lang, uri);
      } else if (model.getValue() !== value) {
        suppressChangeRef.current = true;
        model.setValue(value);
        suppressChangeRef.current = false;
      }

      if (editor.getModel() !== model) {
        suppressChangeRef.current = true;
        editor.setModel(model);
        suppressChangeRef.current = false;
      }
    }, [filePath, value]);

    // Apply theme and editor preferences dynamically
    useEffect(() => {
      const editor = editorRef.current;
      if (!editor) return;
      monaco.editor.setTheme(theme === 'dark' ? 'boa-dark' : 'boa-light');
      editor.updateOptions({
        readOnly,
        fontSize: settings.fontSize,
        fontFamily: `'${settings.fontFamily}', ui-monospace, monospace`,
        tabSize: settings.tabSize,
        autoIndent: settings.autoIndent ? 'full' : 'none',
        wordWrap: settings.wordWrap,
        minimap: { enabled: settings.minimap },
      });
      editor.getModel()?.updateOptions({ tabSize: settings.tabSize, insertSpaces: true });
    }, [theme, readOnly, settings]);

    // Apply diagnostic markers to active model
    useEffect(() => {
      const editor = editorRef.current;
      const model = editor?.getModel();
      if (!model) return;

      const fileDiags = diagnostics.filter((d) => d.file === filePath || d.file === 'main.boa');
      const markers: monaco.editor.IMarkerData[] = fileDiags.map((d) => ({
        startLineNumber: Math.max(1, d.line),
        startColumn: Math.max(1, d.column),
        endLineNumber: Math.max(1, d.endLine || d.line),
        endColumn: Math.max(2, d.endColumn || d.column + 1),
        message: `[${d.code}] ${d.message}`,
        severity:
          d.severity === 'error'
            ? monaco.MarkerSeverity.Error
            : d.severity === 'warning'
              ? monaco.MarkerSeverity.Warning
              : monaco.MarkerSeverity.Info,
      }));

      monaco.editor.setModelMarkers(model, 'boa-compiler', markers);
    }, [diagnostics, filePath]);

    // Reveal line on diagnostic/search/outline click
    useEffect(() => {
      const editor = editorRef.current;
      if (!editor || !revealLine || revealLine.file !== filePath) return;
      editor.revealLineInCenter(revealLine.line);
      editor.setPosition({ lineNumber: revealLine.line, column: 1 });
      editor.focus();
    }, [revealLine, filePath]);

    return (
      <div
        ref={containerRef}
        data-testid="monaco-boa-editor"
        className="h-full w-full overflow-hidden"
      />
    );
  }
);
