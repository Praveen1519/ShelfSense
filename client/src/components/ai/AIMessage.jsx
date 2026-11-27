/**
 * AIMessage.jsx
 * Renders a single message bubble in the AI chat interface.
 * Supports user messages, AI text responses with markdown-lite formatting,
 * loading skeleton, and error state.
 */

import React from 'react';
import { FiCpu, FiUser } from 'react-icons/fi';

// Very light markdown — bold and inline code only
const renderText = (text) => {
  if (!text) return null;
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={i} style={{
          background: 'rgba(99,102,241,0.15)',
          padding: '1px 5px',
          borderRadius: '4px',
          fontSize: '0.85em',
          fontFamily: 'monospace',
        }}>
          {part.slice(1, -1)}
        </code>
      );
    }
    // Handle newlines
    return part.split('\n').map((line, j, arr) => (
      <React.Fragment key={`${i}-${j}`}>
        {line}
        {j < arr.length - 1 && <br />}
      </React.Fragment>
    ));
  });
};

const AIMessage = ({ role, text, isLoading = false, toolsUsed = [] }) => {
  const isUser = role === 'user';

  if (isLoading) {
    return (
      <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
        {/* AI avatar */}
        <div style={{
          width: '32px',
          height: '32px',
          borderRadius: '50%',
          background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}>
          <FiCpu size={16} color="#fff" />
        </div>
        {/* Typing dots */}
        <div style={{
          background: 'var(--surface-2)',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: '12px 12px 12px 4px',
          padding: '12px 16px',
          display: 'flex',
          gap: '4px',
          alignItems: 'center',
        }}>
          {[0, 1, 2].map(i => (
            <span key={i} style={{
              width: '7px',
              height: '7px',
              borderRadius: '50%',
              background: 'var(--primary)',
              display: 'inline-block',
              animation: `typing-dot 1.2s infinite ease-in-out`,
              animationDelay: `${i * 0.2}s`,
            }} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div style={{
      display: 'flex',
      gap: '10px',
      alignItems: 'flex-start',
      flexDirection: isUser ? 'row-reverse' : 'row',
    }}>
      {/* Avatar */}
      <div style={{
        width: '32px',
        height: '32px',
        borderRadius: '50%',
        background: isUser
          ? 'rgba(99,102,241,0.2)'
          : 'linear-gradient(135deg, var(--primary), var(--secondary))',
        border: isUser ? '1px solid rgba(99,102,241,0.4)' : 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}>
        {isUser
          ? <FiUser size={15} color="var(--primary-light)" />
          : <FiCpu size={15} color="#fff" />
        }
      </div>

      {/* Bubble */}
      <div style={{ maxWidth: '78%' }}>
        {/* Tools used badge */}
        {!isUser && toolsUsed.length > 0 && (
          <div style={{
            display: 'flex',
            gap: '4px',
            flexWrap: 'wrap',
            marginBottom: '4px',
          }}>
            {toolsUsed.map(tool => (
              <span key={tool} style={{
                fontSize: '0.6rem',
                padding: '1px 6px',
                borderRadius: '20px',
                background: 'rgba(6,182,212,0.1)',
                color: 'var(--secondary)',
                border: '1px solid rgba(6,182,212,0.2)',
                fontFamily: 'monospace',
              }}>
                🔧 {tool}
              </span>
            ))}
          </div>
        )}

        <div style={{
          background: isUser
            ? 'linear-gradient(135deg, var(--primary), #818cf8)'
            : 'var(--surface-2)',
          border: isUser ? 'none' : '1px solid rgba(255,255,255,0.08)',
          borderRadius: isUser ? '12px 12px 4px 12px' : '12px 12px 12px 4px',
          padding: '10px 14px',
          color: 'var(--text-primary)',
          fontSize: '0.875rem',
          lineHeight: 1.6,
        }}>
          {renderText(text)}
        </div>
      </div>
    </div>
  );
};

export default AIMessage;
