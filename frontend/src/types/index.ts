export type AnalysisStatus = "improved" | "deteriorated" | "stable"

export interface MetricDetail {
  before: number
  after: number
  delta: number
  pct_change: number
  label: string
  description: string
}

export interface FactorScore {
  normalized: number
  weighted: number
  direction: "worsening" | "improving" | "stable"
}

export interface AnalysisResult {
  // RF classification
  result: AnalysisStatus
  confidence: number
  rf_probabilities: Record<string, number>
  // Continuum algorithmic analysis
  deterioration_index: number
  continuum_verdict: string
  align_confidence: number
  analysis_confidence: string
  findings: string[]
  factor_scores: Record<string, FactorScore>
  metric_details: Record<string, MetricDetail>
  // Domain info
  domain_used: string
  user_category: string
}

export interface ChatMessage {
  role: "user" | "assistant"
  content: string
  timestamp: Date
}

/** The full analysis result is forwarded as-is to /api/chat context. */
export interface ChatContext extends AnalysisResult {
  session_id: string
}

export interface ChatRequest {
  messages: Array<{ role: string; content: string }>
  context: ChatContext
}

export interface ChatResponse {
  message: string
  role: "assistant"
}

export type AppStep = "upload" | "analyze" | "chat"
