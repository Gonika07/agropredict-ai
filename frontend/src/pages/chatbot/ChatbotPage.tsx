import React, { useState } from 'react';
import { Bot, Send } from 'lucide-react';
import apiClient from '../../services/api/client';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export function ChatbotPage() {
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    setError('');
    setSending(true);
    const userText = input.trim();
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: userText }]);

    try {
      let sid = sessionId;
      if (!sid) {
        const sRes = await apiClient.post('/chat/sessions', { title: userText.slice(0, 50) });
        sid = sRes.data.id;
        setSessionId(sid);
      }
      const mRes = await apiClient.post(`/chat/sessions/${sid}/messages`, { content: userText });
      setMessages((prev) => [...prev, { role: 'assistant', content: mRes.data.content }]);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'AI Assistant is currently unavailable.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-3xl flex flex-col h-[calc(100vh-8rem)]">
      <div className="mb-4">
        <h1 className="text-2xl font-bold text-forest-950 flex items-center gap-2">
          <Bot className="w-6 h-6 text-emerald-600" />
          AgroPredict AI Assistant
        </h1>
        <p className="text-slate-600 text-sm">Ask about crop cultivation, soil health, irrigation, or pest management.</p>
      </div>

      {error && (
        <div className="mb-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
          {error}
        </div>
      )}

      <div className="flex-1 bg-white rounded-2xl border border-stone-200 shadow-sm p-4 overflow-y-auto space-y-3">
        {messages.length === 0 ? (
          <div className="text-center text-slate-400 text-sm mt-12">
            Start a conversation with AgroPredict AI Assistant.
          </div>
        ) : (
          messages.map((m, idx) => (
            <div
              key={idx}
              className={`p-3.5 rounded-xl max-w-[85%] text-sm whitespace-pre-wrap ${
                m.role === 'user'
                  ? 'ml-auto bg-emerald-600 text-white'
                  : 'bg-stone-100 text-slate-800'
              }`}
            >
              {m.content}
            </div>
          ))
        )}
      </div>

      <form onSubmit={handleSend} className="mt-3 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask an agricultural question..."
          className="flex-1 px-4 py-2.5 rounded-xl border border-stone-300 bg-white"
        />
        <button
          type="submit"
          disabled={sending}
          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
