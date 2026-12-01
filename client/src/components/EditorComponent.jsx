import Editor from '@monaco-editor/react';

function EditorComponent({ language, value, onChange, readOnly = false }) {
  const configureEditor = (monaco) => {
    monaco.editor.defineTheme('codewise-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '82909F', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'C792EA' },
        { token: 'string', foreground: 'A8D9A0' },
        { token: 'number', foreground: 'F0B879' },
        { token: 'type.identifier', foreground: '82CDB1' },
      ],
      colors: {
        'editor.background': '#11151B',
        'editor.foreground': '#DCE4EF',
        'editorLineNumber.foreground': '#687585',
        'editorLineNumber.activeForeground': '#C6D1DE',
        'editorCursor.foreground': '#83DFB4',
        'editor.selectionBackground': '#234438',
        'editor.lineHighlightBackground': '#191F27',
        'editorGutter.background': '#11151B',
        'editorIndentGuide.background1': '#262E38',
        'editorIndentGuide.activeBackground1': '#3E5B4F',
      },
    });
  };

  return (
    <div className="editor-surface">
      <Editor
        height="100%"
        language={language}
        value={value}
        onChange={(nextValue) => onChange(nextValue ?? '')}
        beforeMount={configureEditor}
        theme="codewise-dark"
        options={{
          fontSize: 14,
          lineHeight: 22,
          fontFamily: "'Cascadia Code', 'Fira Code', Consolas, monospace",
          fontLigatures: true,
          lineNumbers: 'on',
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          automaticLayout: true,
          autoIndent: 'full',
          formatOnPaste: true,
          formatOnType: true,
          smoothScrolling: true,
          bracketPairColorization: { enabled: true },
          guides: { bracketPairs: true, indentation: true },
          tabSize: ['javascript', 'typescript'].includes(language) ? 2 : 4,
          readOnly,
          padding: { top: 16 },
          wordWrap: 'on',
        }}
      />
    </div>
  );
}

export default EditorComponent;