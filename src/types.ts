export interface ThemeFile {
  name: string;
  content: string;
}

export interface FileMap {
  [filename: string]: string;
}

export interface ChecklistItem {
  item: string;
  status: "success" | "warning" | "error";
  message: string;
}

export interface SecurityFinding {
  severity: "low" | "medium" | "high";
  description: string;
  recommendation: string;
}

export interface AnalysisResult {
  score: number;
  checklist: ChecklistItem[];
  securityFindings: SecurityFinding[];
  feedbackMarkdown: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}
