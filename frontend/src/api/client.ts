import axios from 'axios'
import type { AnalysisResult, ChatRequest, ChatResponse } from '../types'

// In dev: VITE_API_URL is unset → falls back to '/api' (Vite dev proxy → localhost:8000)
// On phone over LAN: set VITE_API_URL=http://192.168.x.x:8000/api in frontend/.env then rebuild
// On phone via ngrok: set VITE_API_URL=https://your-id.ngrok-free.app/api then rebuild
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api',
  timeout: 30000,
})

export async function analyzeImages(
  beforeImage: File,
  afterImage: File,
  category: string
): Promise<AnalysisResult> {
  const form = new FormData()
  form.append('before_image', beforeImage)
  form.append('after_image', afterImage)
  form.append('category', category)
  const res = await api.post<AnalysisResult>('/analyze', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return res.data
}

export async function sendChatMessage(payload: ChatRequest): Promise<ChatResponse> {
  const res = await api.post<ChatResponse>('/chat', payload)
  return res.data
}
