/**
 * AIShoppingAssistant.jsx
 * Full-screen AI chat panel with:
 *  - Multi-turn conversation memory
 *  - Real-time product cards from DB-grounded tool calls
 *  - Semantic search fallback
 *  - Suggested prompts for new users
 *  - Smooth animations with Framer Motion
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiX, FiSend, FiRefreshCw, FiCpu } from 'react-icons/fi';
import toast from 'react-hot-toast';
import AIMessage from './AIMessage';
import AIProductCard from './AIProductCard';
import { aiService } from '../../services/aiService';

const SUGGESTED_PROMPTS = [
  'Find me a Sony headphones under ₹5000',
  'Which stores have iPhone 15 in stock?',
  'Compare prices for Samsung Galaxy S24',
  'Show me products in Bangalore with low stock',
  'What categories do you have?',
];

const AIShoppingAssistant = ({ isOpen, onClose }) => {
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: "Hi! I'm ShelfSense AI 🛒\n\nI can search **real-time product inventory** from local stores, compare prices, and help you find the best deals nearby.\n\nWhat are you looking for today?",
      products: [],
      toolsUsed: [],
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Focus input when panel opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [isOpen]);

  const sendMessage = useCallback(async (messageText) => {
    const text = messageText || input.trim();
    if (!text || isLoading) return;

    setInput('');
    setIsLoading(true);

    // Add user message immediately
    const userMsg = { id: Date.now().toString(), role: 'user', text, products: [], toolsUsed: [] };
    setMessages(prev => [...prev, userMsg]);

    try {
      const res = await aiService.sendMessage(text, conversationId);
      const { conversationId: newConvId, text: aiText, products, toolsUsed, mode } = res.data.data;

      if (newConvId && !conversationId) {
        setConversationId(newConvId);
      }

      const aiMsg = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        text: aiText,
        products: products || [],
        toolsUsed: toolsUsed || [],
        mode,
      };
      setMessages(prev => [...prev, aiMsg]);
    } catch (error) {
      const errorMsg = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        text: "Sorry, I couldn't connect to the AI backend right now. Please check if `GEMINI_API_KEY` is configured and try again.",
        products: [],
        toolsUsed: [],
      };
      setMessages(prev => [...prev, errorMsg]);
      console.error('[AI Chat] Error:', error.message);
    } finally {
      setIsLoading(false);
    }
  }, [input, isLoading, conversationId]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleClearChat = async () => {
    if (conversationId) {
      try {
        await aiService.clearConversation(conversationId);
      } catch (_) {}
    }
    setConversationId(null);
    setMessages([{
      id: 'welcome-2',
      role: 'assistant',
      text: "Chat cleared! What are you looking for?",
      products: [],
      toolsUsed: [],
    }]);
    toast.success('Conversation cleared');
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, x: 400 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 400 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        style={{
          position: 'fixed',
          right: 0,
          top: 0,
          bottom: 0,
          width: '420px',
          maxWidth: '100vw',
          background: 'var(--surface)',
          borderLeft: '1px solid rgba(255,255,255,0.08)',
          display: 'flex',
          flexDirection: 'column',
          zIndex: 1000,
          boxShadow: '-20px 0 60px rgba(0,0,0,0.5)',
        }}
      >
        {/* Header */}
        <div style={{
          padding: '16px 20px',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          background: 'var(--surface-2)',
        }}>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '10px',
            background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}>
            <FiCpu size={18} color="#fff" />
          </div>
          <div style={{ flex: 1 }}>
            <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              ShelfSense AI
            </h3>
            <p style={{ margin: 0, fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              Powered by Gemini • Real inventory data
            </p>
          </div>
          <button
            onClick={handleClearChat}
            title="Clear conversation"
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              padding: '6px',
              borderRadius: '6px',
            }}
          >
            <FiRefreshCw size={16} />
          </button>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              padding: '6px',
              borderRadius: '6px',
            }}
          >
            <FiX size={18} />
          </button>
        </div>

        {/* Messages area */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: '20px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          scrollbarWidth: 'thin',
          scrollbarColor: 'rgba(255,255,255,0.1) transparent',
        }}>
          {messages.map((msg) => (
            <div key={msg.id}>
              <AIMessage
                role={msg.role}
                text={msg.text}
                toolsUsed={msg.toolsUsed || []}
              />
              {/* Product cards carousel */}
              {msg.products && msg.products.length > 0 && (
                <div style={{
                  marginTop: '12px',
                  marginLeft: '42px',
                  display: 'flex',
                  gap: '10px',
                  overflowX: 'auto',
                  paddingBottom: '6px',
                  scrollbarWidth: 'thin',
                  scrollbarColor: 'rgba(255,255,255,0.1) transparent',
                }}>
                  {msg.products.map((product, idx) => (
                    <AIProductCard key={product.id || idx} product={product} />
                  ))}
                </div>
              )}
            </div>
          ))}

          {/* Loading indicator */}
          {isLoading && (
            <AIMessage role="assistant" isLoading />
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggested prompts (shown when only welcome message exists) */}
        {messages.length <= 1 && !isLoading && (
          <div style={{
            padding: '0 16px 12px',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '6px',
          }}>
            {SUGGESTED_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                onClick={() => sendMessage(prompt)}
                style={{
                  background: 'rgba(99,102,241,0.1)',
                  border: '1px solid rgba(99,102,241,0.25)',
                  borderRadius: '20px',
                  color: 'var(--primary-light)',
                  fontSize: '0.72rem',
                  padding: '5px 12px',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
                onMouseEnter={e => e.target.style.background = 'rgba(99,102,241,0.2)'}
                onMouseLeave={e => e.target.style.background = 'rgba(99,102,241,0.1)'}
              >
                {prompt}
              </button>
            ))}
          </div>
        )}

        {/* Input area */}
        <div style={{
          padding: '12px 16px',
          borderTop: '1px solid rgba(255,255,255,0.08)',
          background: 'var(--surface-2)',
          display: 'flex',
          gap: '10px',
          alignItems: 'flex-end',
        }}>
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about products, prices, availability..."
            disabled={isLoading}
            rows={1}
            style={{
              flex: 1,
              background: 'var(--surface)',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '10px',
              padding: '10px 14px',
              color: 'var(--text-primary)',
              fontSize: '0.875rem',
              resize: 'none',
              outline: 'none',
              lineHeight: 1.5,
              maxHeight: '100px',
              overflowY: 'auto',
              fontFamily: 'inherit',
            }}
            onInput={e => {
              e.target.style.height = 'auto';
              e.target.style.height = Math.min(e.target.scrollHeight, 100) + 'px';
            }}
          />
          <button
            onClick={() => sendMessage()}
            disabled={!input.trim() || isLoading}
            style={{
              background: input.trim() && !isLoading ? 'var(--primary)' : 'rgba(255,255,255,0.1)',
              border: 'none',
              borderRadius: '10px',
              padding: '10px 14px',
              color: input.trim() && !isLoading ? '#fff' : 'var(--text-muted)',
              cursor: input.trim() && !isLoading ? 'pointer' : 'not-allowed',
              transition: 'all 0.2s',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <FiSend size={18} />
          </button>
        </div>

        {/* CSS animation for typing dots */}
        <style>{`
          @keyframes typing-dot {
            0%, 60%, 100% { opacity: 0.2; transform: scale(0.85); }
            30% { opacity: 1; transform: scale(1.1); }
          }
        `}</style>
      </motion.div>
    </AnimatePresence>
  );
};

export default AIShoppingAssistant;
