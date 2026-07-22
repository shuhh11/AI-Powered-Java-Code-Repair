import React, { useState, useEffect, useRef } from 'react';
import { Play, Copy, Check, AlertTriangle, Cpu, Terminal, RefreshCw, FileCode, Braces } from 'lucide-react';
import { BugFixItem, DiffLine } from '../types';

interface WorkspaceViewProps {
  onAddFixToHistory: (fix: BugFixItem) => void;
  onLogSystem: (message: string, type?: 'info' | 'error' | 'success') => void;
  initialCode?: string;
  initialLanguage?: string;
  initialFilename?: string;
  initialExplanation?: string;
  initialDiffs?: DiffLine[];
}

const DEFAULT_JAVA_CODE = `public int factorial(int n) {
    if (n < 0) {
        throw new IllegalArgumentException("Factorial is not defined for negative numbers");
    }
    if (n == 0 || n == 1) {
        return 1;
    }
    return n * factorial(n - 1);
}`;

// Beautiful Java Syntax Highlighter
function highlightJavaCode(codeText: string): string {
  if (!codeText) return "";
  
  // Escape HTML tags to prevent custom rendering bugs
  const escaped = codeText
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  let html = escaped;

  // 1. Comments (single line and multi line) - use placeholders to protect them from other regexes
  const comments: string[] = [];
  html = html.replace(/(\/\/.*|\/\*[\s\S]*?\*\/)/g, (match) => {
    const placeholder = `___COMMENT_placeholder_${comments.length}___`;
    comments.push(`<span class="text-[#727d86] italic text-xs font-semibold">${match}</span>`);
    return placeholder;
  });

  // 2. String literals - protect them too
  const strings: string[] = [];
  html = html.replace(/("[^"\\]*(?:\\.[^"\\]*)*"|'[^'\\]*(?:\\.[^'\\]*)*')/g, (match) => {
    const placeholder = `___STRING_placeholder_${strings.length}___`;
    strings.push(`<span class="text-[#ffbc7e]">${match}</span>`);
    return placeholder;
  });

  // 3. Annotations
  html = html.replace(/(@\w+)/g, '<span class="text-[#d5b3ff]">$1</span>');

  // 4. Java Keywords and Control statements
  const keywords = /\b(return|if|else|for|while|do|switch|case|break|continue|throw|throws|try|catch|finally|instanceof|class|interface|new|this|super|package|import)\b/g;
  html = html.replace(keywords, '<span class="text-[#ff7eb6] font-semibold">$1</span>');

  // 5. Modifiers
  const modifiers = /\b(public|protected|private|static|final|synchronized|volatile|transient|abstract|native)\b/g;
  html = html.replace(modifiers, '<span class="text-[#33b1ff] font-medium">$1</span>');

  // 6. Built-in types, objects and types
  const types = /\b(int|double|float|long|short|byte|char|boolean|void|String|Integer|Double|Float|Long|Boolean|Character|Map|List|Set|HashMap|ArrayList|HashSet|System|System\.out|out|print|println)\b/g;
  html = html.replace(types, '<span class="text-[#78a9ff] font-medium">$1</span>');

  // 7. Numbers
  html = html.replace(/\b(\d+)\b/g, '<span class="text-[#78a9ff]">$1</span>');

  // Restore strings
  strings.forEach((strHtml, index) => {
    html = html.replace(`___STRING_placeholder_${index}___`, strHtml);
  });

  // Restore comments
  comments.forEach((commentHtml, index) => {
    html = html.replace(`___COMMENT_placeholder_${index}___`, commentHtml);
  });

  html = html.replace(/\uE000/g, '<span class="bg-[#93000a]/60 text-[#ffb4ab] line-through decoration-[#ffb4ab]/60 px-0.5 rounded-sm">');
  html = html.replace(/\uE001/g, '</span>');
  html = html.replace(/\uE002/g, '<span class="bg-[#004164] text-[#91cdff] px-0.5 rounded-sm font-bold">');
  html = html.replace(/\uE003/g, '</span>');

  return html;
}

// Highlight Diff Line helper
function highlightDiffLine(lineText: string, type: string): string {
  if (!lineText) return "";

  let prefix = "  ";
  let codePart = lineText;

  if (lineText.startsWith("+ ") || lineText.startsWith("- ") || lineText.startsWith("~ ") || lineText.startsWith("  ")) {
    prefix = lineText.substring(0, 2);
    codePart = lineText.substring(2);
  } else if (lineText.startsWith("+") || lineText.startsWith("-") || lineText.startsWith("~")) {
    prefix = lineText.substring(0, 1) + " ";
    codePart = lineText.substring(1);
  }

  const highlightedCode = highlightJavaCode(codePart);

  let prefixHtml = "";
  if (type === 'added' || prefix.startsWith("+")) {
    prefixHtml = `<span class="text-[#33b1ff] font-bold select-none">+ </span>`;
  } else if (type === 'removed' || prefix.startsWith("-")) {
    prefixHtml = `<span class="text-[#ffb4ab] font-bold select-none">- </span>`;
  } else if (type === 'modified' || prefix.startsWith("~")) {
    prefixHtml = `<span class="text-[#88929c] font-bold select-none">~ </span>`;
  } else {
    prefixHtml = `<span class="opacity-0 select-none">  </span>`;
  }

  return prefixHtml + highlightedCode;
}

// Java Single Function Validator
const validateIsSingleJavaFunction = (codeText: string): { isValid: boolean; reason?: string } => {
  const trimmed = codeText.trim();
  if (!trimmed) {
    return { isValid: false, reason: "Code editor is empty. Please enter a Java function." };
  }

  // Check for class declarations
  if (/\b(?:class|interface|enum|record)\s+\w+/.test(trimmed)) {
    return { isValid: false, reason: "Warning: Class/Interface structure detected. Please paste ONLY the single target Java method (function) itself, without wrapping it in a class definition." };
  }

  // Check for package or imports
  if (/\b(?:package|import)\s+[\w.]+/.test(trimmed)) {
    return { isValid: false, reason: "Warning: Package or import statements detected. This tool is built specifically to analyze and patch a single standalone Java function." };
  }



  // Check matching curly brackets (Validation removed to allow model to fix syntax errors like missing/extra braces)
  let braceCount = 0;
  let hasOpened = false;
  for (let i = 0; i < trimmed.length; i++) {
    const char = trimmed[i];
    if (char === '{') {
      braceCount++;
      hasOpened = true;
    } else if (char === '}') {
      braceCount--;
    }
  }

  // Allow the model to run even if there are mismatched block brackets!
  // if (hasOpened && braceCount !== 0) { ... }

  return { isValid: true };
};

// Helper function to robustly parse JSON output from models
function parseJSONContent(text: string) {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch (e) {
    // Try to extract JSON from markdown code block if model wrapped it
    const jsonMatch = trimmed.match(/```json\s*([\s\S]*?)\s*```/) || trimmed.match(/```\s*([\s\S]*?)\s*```/);
    if (jsonMatch) {
      try {
        return JSON.parse(jsonMatch[1].trim());
      } catch (innerError) {
        // Fall through
      }
    }
    throw e;
  }
}

function computeInlineDiff(oldLine: string, newLine: string): string {
  let start = 0;
  while (start < oldLine.length && start < newLine.length && oldLine[start] === newLine[start]) {
    start++;
  }
  let endOld = oldLine.length - 1;
  let endNew = newLine.length - 1;
  while (endOld >= start && endNew >= start && oldLine[endOld] === newLine[endNew]) {
    endOld--;
    endNew--;
  }
  const prefix = oldLine.substring(0, start);
  const suffix = oldLine.substring(endOld + 1);
  const delText = oldLine.substring(start, endOld + 1);
  const insText = newLine.substring(start, endNew + 1);
  
  let res = prefix;
  if (delText) res += '\uE000' + delText + '\uE001';
  if (insText) res += '\uE002' + insText + '\uE003';
  res += suffix;
  return res;
}

// Simple LCS-based Line Diff Generator
function computeLineDiff(oldText: string, newText: string): DiffLine[] {
  const oldLines = oldText.split('\n');
  const newLines = newText.split('\n');
  
  const dp: number[][] = Array(oldLines.length + 1).fill(0).map(() => Array(newLines.length + 1).fill(0));
  
  for (let i = 1; i <= oldLines.length; i++) {
    for (let j = 1; j <= newLines.length; j++) {
      if (oldLines[i - 1] === newLines[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }
  
  const tempDiffs: DiffLine[] = [];
  let i = oldLines.length;
  let j = newLines.length;
  
  while (i > 0 && j > 0) {
    if (oldLines[i - 1] === newLines[j - 1]) {
      tempDiffs.push({ type: 'normal', text: '  ' + oldLines[i - 1] });
      i--;
      j--;
    } else if (dp[i - 1][j] >= dp[i][j - 1]) {
      tempDiffs.push({ type: 'removed', text: '- ' + oldLines[i - 1] });
      i--;
    } else {
      tempDiffs.push({ type: 'added', text: '+ ' + newLines[j - 1] });
      j--;
    }
  }
  while (i > 0) {
    tempDiffs.push({ type: 'removed', text: '- ' + oldLines[i - 1] });
    i--;
  }
  while (j > 0) {
    tempDiffs.push({ type: 'added', text: '+ ' + newLines[j - 1] });
    j--;
  }
  
  const reversed = tempDiffs.reverse();
  const finalDiffs: DiffLine[] = [];
  
  for (let k = 0; k < reversed.length; k++) {
    if (k < reversed.length - 1 && reversed[k].type === 'removed' && reversed[k+1].type === 'added') {
      const removedText = reversed[k].text.substring(2);
      const addedText = reversed[k+1].text.substring(2);
      const inlineText = computeInlineDiff(removedText, addedText);
      finalDiffs.push({ type: 'modified' as any, text: '~ ' + inlineText });
      k++;
    } else {
      finalDiffs.push(reversed[k]);
    }
  }
  return finalDiffs;
}

export default function WorkspaceView({
  onAddFixToHistory,
  onLogSystem,
  initialCode,
  initialLanguage,
  initialFilename,
  initialExplanation,
  initialDiffs
}: WorkspaceViewProps) {
  // Config States (Internally static to Java as mandated)
  const [code, setCode] = useState(DEFAULT_JAVA_CODE);
  const [model, setModel] = useState("custom-local-model");
  const [apiUrl, setApiUrl] = useState(import.meta.env.VITE_MODEL_API_URL || "https://bunion-purebred-pants.ngrok-free.dev/v1");

  // REFS for sync scrolling and syntax highlighting editor
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const lineNumbersRef = useRef<HTMLDivElement>(null);

  const diffScrollRef = useRef<HTMLDivElement>(null);
  const diffLineNumbersRef = useRef<HTMLDivElement>(null);

  // Scroll sync callback
  const handleScroll = () => {
    if (textareaRef.current) {
      const scrollTop = textareaRef.current.scrollTop;
      const scrollLeft = textareaRef.current.scrollLeft;
      
      if (preRef.current) {
        preRef.current.scrollTop = scrollTop;
        preRef.current.scrollLeft = scrollLeft;
      }
      if (lineNumbersRef.current) {
        lineNumbersRef.current.style.transform = `translateY(-${scrollTop}px)`;
      }
    }
  };

  const handleDiffScroll = () => {
    if (diffScrollRef.current && diffLineNumbersRef.current) {
      const scrollTop = diffScrollRef.current.scrollTop;
      diffLineNumbersRef.current.style.transform = `translateY(-${scrollTop}px)`;
    }
  };

  // Sync scroll positions when code is populated or loaded
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.scrollTop = 0;
      textareaRef.current.scrollLeft = 0;
    }
    if (preRef.current) {
      preRef.current.scrollTop = 0;
      preRef.current.scrollLeft = 0;
    }
    if (lineNumbersRef.current) {
      lineNumbersRef.current.style.transform = `translateY(0px)`;
    }
  }, [code]);

  // AI Fixed Results States
  const [isFixing, setIsFixing] = useState(false);
  const [fixResult, setFixResult] = useState<{
    explanation: string;
    fixedCode: string;
    diffLines: DiffLine[];
  } | null>(null);

  const [copiedInput, setCopiedInput] = useState(false);
  const [copiedOutput, setCopiedOutput] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Synchronize with external loading, e.g. from history view click
  useEffect(() => {
    if (initialCode) {
      setCode(initialCode);
      if (initialExplanation && initialDiffs) {
        setFixResult({
          explanation: initialExplanation,
          fixedCode: initialCode,
          diffLines: initialDiffs
        });
      } else {
        setFixResult(null);
      }
    }
  }, [initialCode, initialLanguage, initialFilename, initialExplanation, initialDiffs]);

  // Trigger Gemini API Fixing via Backend server
  const handleFixCode = async () => {
    if (!code.trim()) {
      onLogSystem("Error: Code area is empty.", 'error');
      setErrorMessage("Please enter some Java code first.");
      return;
    }

    // Run custom validator to check if pure single function matches strictly
    const validation = validateIsSingleJavaFunction(code);
    if (!validation.isValid) {
      onLogSystem(`Validation Error: ${validation.reason}`, 'error');
      setErrorMessage(validation.reason || "Validation failed.");
      return;
    }

    setIsFixing(true);
    setErrorMessage(null);
    setFixResult(null);
    onLogSystem(`Started AI function analysis using ${model}...`, 'info');

    try {
      const MODEL_API_KEY = import.meta.env.VITE_MODEL_API_KEY || "";
      const language = 'java';
      
      const systemPrompt = `You are BugPatch, an expert developer and automated bug correction engine.
Your goal is to parse the user's provided code (written in ${language}), find any syntax or logical bugs, and output the correct version along with a highly precise diff.

You must reply with a JSON object conforming exactly to this schema:
- explanation: A concise, technical explanation of the identified bug and the fix (1-3 sentences).
- fixedCode: The complete, revised content of the code file.
- diffLines: An array of all lines from the reconstructed diff, tracking original unchanged lines, removed lines, and added lines in sequence.
  Each line in diffLines must have:
    - type: 'normal' (for unchanged context lines), 'removed' (for lines in original that are replaced, with no '+' prefix, maybe '-' prefix), 'added' (for replacement lines, with a '+' prefix).
    - text: The actual line content (including spacing/indentation, optional + or - prefix). Make sure all code lines are accounted for from beginning to end so the user can see the full file.
`;

      const userPrompt = `Language: ${language}
Code:
\`\`\`${language}
${code}
\`\`\`
Please analyze this code and provide the bugfix details according to your schema instructions.`;

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "true",
      };
      if (MODEL_API_KEY) {
        headers["Authorization"] = `Bearer ${MODEL_API_KEY}`;
      }

      const payload = {
        model: model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        response_format: { type: "json_object" }
      };

      // Strip trailing slash if present
      const cleanApiUrl = apiUrl.replace(/\/$/, "");
      const targetUrl = `${cleanApiUrl}/chat/completions`;
      
      // Use our dedicated Vercel serverless proxy to bypass browser CORS completely
      const urlToFetch = `/api/proxy`;
      
      const response = await fetch(urlToFetch, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          targetUrl,
          payload,
          apiKey: MODEL_API_KEY
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        if (errorText.includes("Ngrok") || errorText.includes("<!DOCTYPE html>")) {
          throw new Error("Neural Link Severed: The BugPatch AI Engine is currently offline or unreachable. Please wake up your Colab instance and verify the Ngrok tunnel.");
        }
        throw new Error(`API Disconnected (${response.status}): Could not communicate with the model server.`);
      }

      let responseText = "";
      try {
        const responseData: any = await response.json();
        responseText = responseData.choices?.[0]?.message?.content;
        if (!responseText) {
          throw new Error(`No response content generated. URL was: ${urlToFetch}`);
        }
      } catch (jsonErr: any) {
        throw new Error(`JSON Parse Error at ${urlToFetch}: ${jsonErr.message}`);
      }

      const data = parseJSONContent(responseText);
      
      let computedDiffs = data.diffLines || [];
      if (computedDiffs.length === 0 || (computedDiffs.length === 1 && computedDiffs[0].text.includes("Successfully processed"))) {
        computedDiffs = computeLineDiff(code.trimEnd(), (data.fixedCode || code).trimEnd());
      }

      // Update state
      setFixResult({
        explanation: data.explanation || "No logical bugs found, structural verification checks passed.",
        fixedCode: data.fixedCode || code,
        diffLines: computedDiffs
      });

      // Save to History with custom readable identifier instead of artificial filename
      const mockHistoryId = 'fix_' + Date.now();
      const newHistoryItem: BugFixItem = {
        id: mockHistoryId,
        status: 'success',
        targetFile: 'Java Function Patch',
        engine: model,
        timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
        originalCode: code,
        fixedCode: data.fixedCode || code,
        diffLines: data.diffLines || [],
        explanation: data.explanation || 'Analyzed code changes complete.',
        language: 'java'
      };
      
      onAddFixToHistory(newHistoryItem);
      onLogSystem(`Successfully generated patch for Java Function. Diff computed correctly.`, 'success');
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || "Network request failed. Ensure backend dependencies are correctly active.");
      onLogSystem(`Failed code analysis: ${err.message}`, 'error');
    } finally {
      setIsFixing(false);
    }
  };

  const handleCopyInput = () => {
    navigator.clipboard.writeText(code);
    setCopiedInput(true);
    setTimeout(() => setCopiedInput(false), 2000);
  };

  const handleCopyOutput = () => {
    if (fixResult) {
      navigator.clipboard.writeText(fixResult.fixedCode);
      setCopiedOutput(true);
      setTimeout(() => setCopiedOutput(false), 2000);
    }
  };

  const handleAcceptFix = () => {
    if (fixResult) {
      setCode(fixResult.fixedCode);
      setSuccessToast("Patch successfully applied and merged into working editor state!");
      setFixResult(null);
      onLogSystem(`Patch accepted. Code synchronized.`, 'success');
      setTimeout(() => setSuccessToast(null), 4000);
    }
  };

  const handleRejectFix = () => {
    setFixResult(null);
    onLogSystem(`Patch rejected. Editor state unmodified.`, 'info');
  };

  // Simple line numbering helper
  const lineCount = code.split('\n').length;

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#131313] relative overflow-hidden h-full">
      {/* Dynamic Top Bar Selection */}
      <div className="bg-[#1c1b1b] border-b border-[#3f4851] flex flex-wrap gap-4 items-center px-4 h-14 shrink-0 z-10">
        <div className="flex items-center gap-3">
          <Braces size={16} className="text-[#33b1ff]" />
          <span className="font-mono text-xs font-semibold text-[#e5e2e1]">Java Function Debug Workspace</span>
        </div>

        <div className="flex-1"></div>

        <div className="flex items-center gap-4">
          {/* API URL Input */}
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] text-[#bec7d3] hidden sm:inline">BACKEND API:</span>
            <input
              type="text"
              value={apiUrl}
              onChange={(e) => setApiUrl(e.target.value)}
              className="bg-[#201f1f] text-[#bec7d3] text-xs font-mono py-1 px-2 border border-[#3f4851] rounded w-64 focus:outline-none focus:border-[#33b1ff]"
              placeholder="e.g. https://xxx.ngrok.app/v1"
            />
          </div>

          {/* Model Selection */}
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] text-[#bec7d3] hidden sm:inline">MODEL:</span>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="bg-[#201f1f] text-[#bec7d3] text-xs font-mono py-1 px-2 border border-[#3f4851] rounded cursor-pointer hover:text-[#e5e2e1] focus:outline-none"
            >
              <option value="custom-local-model">custom-local-model</option>
              <option value="Gemma-3-1b-lora">Gemma-3-1b-lora (Default)</option>
              <option value="ft-bugpatch-llama3-8b">ft-bugpatch-llama3-8b</option>
              <option value="ft-bugpatch-deepseek-7b">ft-bugpatch-deepseek-7b</option>
              <option value="ft-bugpatch-mistral-7b">ft-bugpatch-mistral-7b</option>
            </select>
          </div>

          {/* Trigger Button */}
          <button
            onClick={handleFixCode}
            disabled={isFixing}
            className="bg-[#33b1ff] hover:brightness-110 active:opacity-90 text-[#001e31] gap-1 px-3 py-1.5 rounded font-mono text-[11px] font-semibold flex items-center transition-all disabled:opacity-50"
          >
            <RefreshCw size={12} className={`shrink-0 ${isFixing ? 'animate-spin' : ''}`} />
            <span>{isFixing ? "ANALYZING..." : "GENERATE PATCH"}</span>
          </button>
        </div>
      </div>

      {/* Grid Content Split Editors */}
      <div className="flex-grow flex flex-col lg:flex-row divide-y lg:divide-y-0 lg:divide-x divide-[#3f4851] overflow-hidden bg-[#0e0e0e]">
        
        {/* Left Side: Editor Inputs */}
        <section className="flex-1 flex flex-col bg-[#161616] min-w-0 overflow-hidden relative">
          <div className="h-10 border-b border-[#3f4851] flex items-center justify-between px-4 bg-[#1c1b1b] shrink-0">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] font-semibold text-[#bec7d3] uppercase tracking-wider">Buggy Java Function</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopyInput}
                className="text-[#bec7d3] hover:text-[#e5e2e1] p-1.5 rounded hover:bg-[#201f1f] transition-all"
                title="Copy Source"
              >
                {copiedInput ? <Check size={14} className="text-[#91cdff]" /> : <Copy size={14} />}
              </button>
            </div>
          </div>

          {/* Rich Editor Area with Scroll Sync Syntax Highlighting */}
          <div className="flex-1 flex overflow-hidden font-mono text-[13px] leading-relaxed relative self-stretch">
            {/* Visual numbers column */}
            <div className="w-11 h-full overflow-hidden relative grow-0 shrink-0 select-none">
              <div
                ref={lineNumbersRef}
                className="absolute top-0 left-0 w-full bg-[#131313] py-4 text-right pr-3 text-[#88929c] border-r border-[#3f4851] font-semibold text-[11px] h-fit"
              >
                {Array.from({ length: lineCount }).map((_, i) => (
                  <div key={i} style={{ height: '20.4px', lineHeight: '20.4px' }}>{i + 1}</div>
                ))}
              </div>
            </div>

            {/* Overlapping Textarea and Highlight Layer Container */}
            <div className="flex-grow min-w-0 relative h-full overflow-hidden bg-[#161616]">
              {/* Highlight layer rendered underneath */}
              <pre
                ref={preRef}
                className="absolute inset-0 select-none pointer-events-none overflow-hidden bg-transparent break-words whitespace-pre-wrap text-[#e5e2e1]"
                style={{
                  fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                  fontSize: '12px',
                  lineHeight: '1.7',
                  padding: '16px',
                  margin: '0px',
                  border: '0px',
                }}
                dangerouslySetInnerHTML={{ __html: highlightJavaCode(code) }}
              />

              {/* Editing Textarea layered perfectly on top */}
              <textarea
                ref={textareaRef}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onScroll={handleScroll}
                className="absolute inset-0 bg-transparent text-transparent caret-[#33b1ff] resize-none focus:outline-none overflow-auto break-words whitespace-pre-wrap select-text z-10"
                style={{
                  fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                  fontSize: '12px',
                  lineHeight: '1.7',
                  padding: '16px',
                  margin: '0px',
                  border: '0px',
                  WebkitTextFillColor: 'transparent',
                }}
                placeholder="Paste Java method or single-function code here..."
              />
            </div>
          </div>

          {/* Mini source details bar */}
          <div className="h-8 border-t border-[#3f4851] flex items-center justify-between px-4 bg-[#1c1b1b] shrink-0 font-mono text-[11px] text-[#bec7d3]">
            <span>UTF-8 • Line {lineCount}</span>
            <span className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#33b1ff]"></span> Local Instance Active
            </span>
          </div>
        </section>

        {/* Right Side: Output and Git-Diff Screen */}
        <section className="flex-1 flex flex-col bg-[#161616] min-w-0 overflow-hidden relative">
          <div className="h-10 border-b border-[#3f4851] flex justify-between items-center px-4 bg-[#1c1b1b] shrink-0">
            <span className="font-mono text-[11px] font-semibold text-[#33b1ff] uppercase tracking-wider">AI Bugfix Patch Generator</span>
            {fixResult && (
              <div className="flex gap-2">
                <button
                  onClick={handleRejectFix}
                  className="px-2 py-1 text-[10px] font-mono font-bold tracking-wider bg-[#353534] border border-[#3f4851] rounded hover:bg-[#201f1f] text-[#e5e2e1] transition-colors"
                >
                  REJECT
                </button>
                <button
                  onClick={handleAcceptFix}
                  className="px-2 py-1 text-[10px] font-mono font-bold tracking-wider bg-[#33b1ff] text-[#001e31] border border-[#33b1ff] rounded hover:brightness-110 transition-colors"
                >
                  APPLY FIXED PATCH
                </button>
              </div>
            )}
          </div>

          {/* Result Layout / Interactive Diffs */}
          <div className="flex-grow flex flex-col relative select-text h-full overflow-hidden bg-[#161616]">
            {/* Success notifications */}
            {successToast && (
              <div className="bg-[#004164]/30 border-b border-[#33b1ff] text-[#91cdff] px-4 py-2 text-xs flex items-center gap-2 shrink-0 animate-fadeIn">
                <Check size={14} className="animate-bounce" />
                <span>{successToast}</span>
              </div>
            )}

            {/* Error Message if failed */}
            {errorMessage && (
              <div className="bg-[#93000a]/20 border-b border-[#ffb4ab] text-[#ffb4ab] px-4 py-2 text-xs flex items-center gap-2 animate-pulse shrink-0">
                <AlertTriangle size={14} />
                <div className="flex-1 font-mono">{errorMessage}</div>
              </div>
            )}

            {/* Empty Context State */}
            {!isFixing && !fixResult && !errorMessage && (
              <div className="flex-grow flex flex-col items-center justify-center text-center p-6 text-[#bec7d3] h-full">
                <Cpu size={36} className="text-[#3f4851] mb-3 animate-pulse" />
                <h4 className="font-sans font-semibold text-sm text-[#e5e2e1] mb-1">Patch Workspace Idle</h4>
              </div>
            )}

            {/* Loading Thinking logs simulator */}
            {isFixing && (
              <div className="flex-grow flex flex-col items-center justify-center p-6 h-full text-[#bec7d3]">
                <RefreshCw size={36} className="text-[#33b1ff] animate-spin mb-4" />
                <h4 className="font-sans font-semibold text-sm text-[#e5e2e1] mb-2 animate-bounce">Analyzing bug patterns...</h4>
              </div>
            )}

            {/* Corrected Content Panel with inline Diffs - CODE FIRST, EXPLANATION BELOW */}
            {!isFixing && fixResult && (
              <div className="flex-grow flex flex-col relative h-full overflow-hidden self-stretch">
                
                {/* Exact same editor body style as the input field */}
                <div className="flex-grow flex overflow-hidden font-mono text-[13px] leading-relaxed relative self-stretch">
                  
                  {/* Local line-numbers matching left editor styling perfectly */}
                  <div className="w-11 h-full overflow-hidden relative grow-0 shrink-0 select-none">
                    <div
                      ref={diffLineNumbersRef}
                      className="absolute top-0 left-0 w-full bg-[#131313] py-4 text-right pr-3 text-[#88929c] border-r border-[#3f4851] font-semibold text-[11px] h-fit transition-transform duration-0 animate-fadeIn"
                    >
                      {fixResult.diffLines.map((_, i) => (
                        <div key={i} style={{ height: '20.4px', lineHeight: '20.4px' }}>{i + 1}</div>
                      ))}
                    </div>
                  </div>

                  {/* Overlapping/Equivalent scrollable container for the Diff Lines list code block */}
                  <div className="flex-grow min-w-0 relative h-full overflow-hidden bg-[#161616]">
                    <div
                      ref={diffScrollRef}
                      onScroll={handleDiffScroll}
                      className="absolute inset-0 overflow-auto py-4 font-mono text-[12px] leading-[1.7] select-text z-10"
                      style={{
                        fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                      }}
                    >
                      {fixResult.diffLines && fixResult.diffLines.length > 0 ? (
                        !fixResult.diffLines.some(line => line.type === 'added' || line.type === 'removed') ? (
                          <div className="flex flex-col items-center justify-center py-16 text-[#bec7d3] h-full">
                            <Check size={40} className="text-[#3ffb5a] mb-4 opacity-80" />
                            <div className="font-sans font-bold text-lg text-[#e5e2e1] mb-2 tracking-wide">Code Looks Perfect</div>
                            <div className="text-sm font-mono opacity-80">The AI model analyzed your code and found no necessary changes.</div>
                          </div>
                        ) : (
                          <div className="w-full">
                            {fixResult.diffLines.map((line, idx) => {
                              let rowBg = 'hover:bg-[#1c1b1b]/50';
                              let rowText = 'text-[#e5e2e1]';
                              let borderStyle = 'pl-2 border-l-2 border-transparent';
                              
                              if (line.type === 'removed') {
                                rowBg = 'bg-[#93000a]/15 hover:bg-[#93000a]/20';
                                rowText = 'text-[#ffb4ab]';
                                borderStyle = 'border-l-2 border-[#ffb4ab] pl-2';
                              } else if (line.type === 'added') {
                                rowBg = 'bg-[#004164]/25 hover:bg-[#004164]/35';
                                rowText = 'text-[#91cdff]';
                                borderStyle = 'border-l-2 border-[#33b1ff] pl-2';
                              } else if ((line as any).type === 'modified') {
                                rowBg = 'bg-[#3f4851]/15 hover:bg-[#3f4851]/25';
                                rowText = 'text-[#e5e2e1]';
                                borderStyle = 'border-l-2 border-[#88929c] pl-2';
                              }
                              
                              return (
                                <div
                                  key={idx}
                                  className={`${rowBg} ${rowText} px-4 flex items-start py-0.5`}
                                  style={{ minHeight: '20.4px', lineHeight: '20.4px' }}
                                >
                                  <span 
                                    className={`${borderStyle} font-mono text-[12px] whitespace-pre-wrap break-all w-full`}
                                    dangerouslySetInnerHTML={{ __html: highlightDiffLine(line.text, line.type) }}
                                  />
                                </div>
                              );
                            })}
                          </div>
                        )
                      ) : (
                        <div className="text-[#bec7d3] italic text-center py-6">
                          Formatting changes and insertions applied. Accepts to see final changes.
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Match base height bar style precisely */}
                <div className="h-8 border-t border-[#3f4851] flex items-center justify-between px-4 bg-[#1c1b1b] shrink-0 font-mono text-[11px] text-[#bec7d3]">
                  <span>Java Patch Model State • Aligned</span>
                  <span className="flex items-center gap-1 text-[#33b1ff]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#3ffb5a]"></span> Sync Active
                  </span>
                </div>

              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
