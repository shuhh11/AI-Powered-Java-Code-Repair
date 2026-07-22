export interface DiffLine {
  type: 'added' | 'removed' | 'normal';
  text: string;
}

export interface BugFixItem {
  id: string;
  status: 'success' | 'error';
  targetFile: string;
  engine: string;
  timestamp: string;
  originalCode: string;
  fixedCode: string;
  diffLines: DiffLine[];
  explanation: string;
  language: string;
}

export interface TerminalLine {
  id: string;
  type: 'input' | 'output' | 'error' | 'success';
  text: string;
}

export interface SystemLog {
  timestamp: string;
  type: 'info' | 'error' | 'success';
  message: string;
}
