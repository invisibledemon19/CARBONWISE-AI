import React, { useEffect, useState, useRef } from 'react';
import { Sparkles, RefreshCw, Send, MessageSquare, User, Bot, Trophy } from 'lucide-react';

interface InsightsProps {
  token: string;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export const Insights: React.FC<InsightsProps> = ({ token }) => {
  const [insights, setInsights] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Chat states
  const [chatMessage, setChatMessage] = useState('');
  const [chatHistory, setChatHistory] = useState<Message[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const fetchInsights = async (force = false) => {
    if (force) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const url = force
        ? 'http://localhost:3001/api/v1/insights/refresh'
        : 'http://localhost:3001/api/v1/insights/latest';
        
      const response = await fetch(url, {
        method: force ? 'POST' : 'GET',
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || data.message || 'Could not fetch insights');
      
      setInsights(data);
    } catch (err: any) {
      setError(err.message || 'Could not connect to API server.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchInsights();
  }, [token]);

  // Scroll to bottom on chat history update
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, chatLoading]);

  // Chat message submission (streams response using SSE)
  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatMessage.trim() || chatLoading) return;

    const userText = chatMessage;
    setChatMessage('');
    setChatLoading(true);

    const newUserMsg: Message = {
      role: 'user',
      content: userText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setChatHistory((prev) => [...prev, newUserMsg]);

    const newAssistantMsg: Message = {
      role: 'assistant',
      content: '',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setChatHistory((prev) => [...prev, newAssistantMsg]);

    try {
      const response = await fetch('http://localhost:3001/api/v1/insights/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: userText,
          history: chatHistory,
        }),
      });

      if (!response.ok || !response.body) {
        throw new Error('Streaming failed');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed.startsWith('data:')) {
            const dataStr = trimmed.substring(5).trim();
            if (dataStr === '[DONE]') continue;
            try {
              const parsed = JSON.parse(dataStr);
              if (parsed.text) {
                // Append text chunk to the last assistant message
                setChatHistory((prev) => {
                  const updated = [...prev];
                  const last = updated[updated.length - 1];
                  if (last && last.role === 'assistant') {
                    last.content += parsed.text;
                  }
                  return updated;
                });
              }
            } catch (err) {
              // Handle JSON parse error on incomplete chunks
            }
          }
        }
      }
    } catch (err) {
      setChatHistory((prev) => {
        const updated = [...prev];
        const last = updated[updated.length - 1];
        if (last && last.role === 'assistant') {
          last.content = 'Sorry, I encountered an error connecting to the streaming service. Please try again.';
        }
        return updated;
      });
    } finally {
      setChatLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 max-w-6xl mx-auto space-y-8 animate-pulse text-left">
        <div className="h-10 bg-slate-200 dark:bg-forest-900 rounded-lg w-1/4"></div>
        <div className="h-44 bg-slate-200 dark:bg-forest-900 rounded-2xl"></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-40 bg-slate-200 dark:bg-forest-900 rounded-2xl"></div>
          <div className="h-40 bg-slate-200 dark:bg-forest-900 rounded-2xl"></div>
          <div className="h-40 bg-slate-200 dark:bg-forest-900 rounded-2xl"></div>
        </div>
      </div>
    );
  }

  const categoryColorClass = (cat: string) => {
    switch (cat) {
      case 'TRANSPORT': return 'bg-forest-800 text-white';
      case 'ENERGY': return 'bg-forest-600 text-white';
      case 'DIET': return 'bg-forest-400 text-slate-950';
      default: return 'bg-red-400 text-slate-950';
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-8 text-left animate-fade-in">
      {/* Header bar */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-extrabold text-forest-900 dark:text-white mb-1">AI Carbon Insights</h1>
          <p className="text-sm text-slate-500 dark:text-forest-400">Personalized eco coaching powered by Claude.</p>
        </div>

        <button
          onClick={() => fetchInsights(true)}
          disabled={refreshing}
          className="p-3 bg-slate-100 hover:bg-slate-200 dark:bg-forest-900 dark:hover:bg-forest-800 rounded-xl transition-all text-slate-700 dark:text-forest-200 flex items-center space-x-2 border border-slate-200 dark:border-forest-800"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          <span className="text-xs font-semibold">{refreshing ? 'Refreshing...' : 'Regenerate'}</span>
        </button>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-950/20 border-l-4 border-red-500 p-4 rounded-xl text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* Challenge Card */}
      {insights && (
        <div className="glass-panel p-8 rounded-3xl relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border-l-4 border-l-forest-500">
          <div className="space-y-3 max-w-xl">
            <div className="flex items-center space-x-2 text-forest-600 dark:text-forest-400">
              <Trophy className="w-5 h-5 fill-current" />
              <span className="text-xs font-extrabold uppercase tracking-wider">Weekly Green Challenge</span>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{insights.weeklyChallengeTitle}</h2>
            <p className="text-sm text-slate-600 dark:text-forest-300 leading-relaxed">{insights.weeklyChallengeDesc}</p>
          </div>

          <div className="bg-forest-100 dark:bg-forest-950/60 border border-forest-500/20 rounded-2xl p-4 text-center md:min-w-44 self-stretch md:self-auto flex flex-col justify-center">
            <span className="text-[10px] uppercase font-bold text-forest-600 dark:text-forest-400 tracking-wider">Est. CO2 Reduction</span>
            <div className="text-3xl font-extrabold text-forest-800 dark:text-forest-200 my-1">
              -{insights.weeklyChallengeCO2Savings} kg
            </div>
            <span className="text-[10px] text-slate-500 dark:text-forest-400">if challenge completed</span>
          </div>
        </div>
      )}

      {/* Suggested Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {insights?.cards?.map((card: any) => (
          <div key={card.id} className="glass-card p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <span className={`px-2 py-0.5 text-[10px] font-extrabold uppercase rounded-full ${categoryColorClass(card.category)}`}>
                {card.category}
              </span>
              <h4 className="font-bold text-slate-900 dark:text-white text-base">{card.title}</h4>
              <p className="text-xs text-slate-600 dark:text-forest-300 leading-relaxed">{card.description}</p>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-forest-900/50">
              <span className="text-xs text-slate-500 dark:text-forest-400 font-medium">Est. Savings:</span>
              <span className="text-sm font-extrabold text-forest-750 dark:text-forest-300">-{card.co2SavingsKg} kg/mo</span>
            </div>
          </div>
        ))}
      </div>

      {/* AI Chat Panel */}
      <div className="glass-panel rounded-3xl overflow-hidden flex flex-col h-[500px]">
        {/* Chat Header */}
        <div className="bg-slate-100 dark:bg-forest-900 px-6 py-4 flex items-center space-x-3 border-b border-slate-200 dark:border-forest-850">
          <div className="w-10 h-10 bg-forest-600 rounded-full flex items-center justify-center text-white shadow-md">
            <Sparkles className="w-5 h-5 fill-current" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-sm">CarbonWise AI Coach</h3>
            <span className="text-xs text-forest-600 dark:text-forest-400 flex items-center space-x-1">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-ping"></span>
              <span className="font-semibold">Online • Streaming Active</span>
            </span>
          </div>
        </div>

        {/* Chat History */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {chatHistory.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center space-y-3 max-w-sm mx-auto">
              <MessageSquare className="w-10 h-10 text-slate-300 dark:text-forest-800" />
              <h4 className="font-bold text-slate-700 dark:text-forest-300 text-sm">Ask your Carbon Coach</h4>
              <p className="text-xs text-slate-500 dark:text-forest-400">Ask how to reduce your commute emissions, compare electricity savings, or plan an eco-diet!</p>
            </div>
          ) : (
            chatHistory.map((msg, index) => (
              <div
                key={index}
                className={`flex space-x-3 max-w-2xl ${msg.role === 'user' ? 'ml-auto flex-row-reverse space-x-reverse' : 'mr-auto'}`}
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white flex-shrink-0 ${
                  msg.role === 'user' ? 'bg-slate-500' : 'bg-forest-600'
                }`}>
                  {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                <div className={`rounded-2xl p-4 text-sm leading-relaxed border ${
                  msg.role === 'user'
                    ? 'bg-slate-100 dark:bg-forest-850 border-slate-200 dark:border-forest-800/40 text-slate-800 dark:text-forest-100'
                    : 'bg-white dark:bg-forest-900 border-slate-100 dark:border-forest-850 text-slate-800 dark:text-forest-100 shadow-sm'
                }`}>
                  <p className="whitespace-pre-wrap">{msg.content || (chatLoading && index === chatHistory.length - 1 ? 'Typing...' : '')}</p>
                  <span className="text-[9px] text-slate-400 dark:text-forest-500 block text-right mt-1.5">
                    {msg.timestamp}
                  </span>
                </div>
              </div>
            ))
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Chat Input */}
        <form onSubmit={handleChatSubmit} className="bg-slate-100 dark:bg-forest-900 p-4 border-t border-slate-200/50 dark:border-forest-850 flex items-center space-x-3">
          <input
            type="text"
            required
            value={chatMessage}
            onChange={(e) => setChatMessage(e.target.value)}
            disabled={chatLoading}
            placeholder="Type your message to the Carbon Coach..."
            className="flex-1 bg-white dark:bg-forest-950 border border-slate-200 dark:border-forest-850 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-forest-500 text-slate-800 dark:text-white"
          />
          <button
            type="submit"
            disabled={chatLoading}
            className="p-3 bg-forest-700 hover:bg-forest-600 dark:bg-forest-600 dark:hover:bg-forest-500 text-white rounded-xl transition-all shadow-md disabled:opacity-50"
            aria-label="Send message"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
