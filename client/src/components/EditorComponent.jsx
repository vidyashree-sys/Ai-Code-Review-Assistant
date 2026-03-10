import Editor from '@monaco-editor/react';

function EditorComponent({language, value, onChange}){
  
        return(
            <div className="h-100 border border-secondary rounded overflow-hidden">
      <Editor
        height="100%"
       language={language}
       value={value}
       onChange={onChange}
        theme="vs-dark"
         options={{
          fontSize: 14,
          minimap: { enabled: false }, // Hides that tiny code map on the right
          scrollBeyondLastLine: false,
        }}
      />
    
    </div>
  );
        

}

export default EditorComponent;