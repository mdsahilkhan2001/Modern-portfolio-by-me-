 import React, { useState, useEffect } from 'react';

export default function CursorFollower() {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [isVisible, setIsVisible] = useState(false);
  const [isClicking, setIsClicking] = useState(false);
  const [trail, setTrail] = useState([]);
  const [theme, setTheme] = useState('light');

  // Detect theme
  useEffect(() => {
    const checkTheme = () => {
      const isDark = document.documentElement.classList.contains('dark');
      setTheme(isDark ? 'dark' : 'light');
    };
    
    checkTheme();
    
    const observer = new MutationObserver(checkTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    return () => observer.disconnect();
  }, []);

  // Mouse tracking
  useEffect(() => {
    const updateMousePosition = (e) => {
      const newPos = { x: e.clientX, y: e.clientY, id: Date.now() };
      setMousePosition(newPos);
      setIsVisible(true);
      
      // Add to trail
      setTrail(prev => [...prev, newPos].slice(-8));
    };

    const handleMouseDown = () => setIsClicking(true);
    const handleMouseUp = () => setIsClicking(false);
    const handleMouseLeave = () => {
      setIsVisible(false);
      setIsClicking(false);
    };

    window.addEventListener('mousemove', updateMousePosition);
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      window.removeEventListener('mousemove', updateMousePosition);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);

  // Decay trail
  useEffect(() => {
    const interval = setInterval(() => {
      setTrail(prev => prev.slice(1));
    }, 50);
    return () => clearInterval(interval);
  }, []);

  const colors = theme === 'dark' 
    ? {
        primary: '#60a5fa',
        secondary: '#a78bfa',
        glow: 'rgba(96, 165, 250, 0.4)',
        trail: 'rgba(167, 139, 250, 0.3)',
      }
    : {
        primary: '#3b82f6',
        secondary: '#8b5cf6',
        glow: 'rgba(59, 130, 246, 0.3)',
        trail: 'rgba(139, 92, 246, 0.2)',
      };

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-[9999]">
      {/* Trail effect */}
      {trail.map((pos, index) => (
        <div
          key={pos.id}
          className="absolute rounded-full transition-all duration-300"
          style={{
            left: pos.x - 4,
            top: pos.y - 4,
            width: '8px',
            height: '8px',
            background: colors.trail,
            opacity: (index + 1) / trail.length * 0.5,
            transform: `scale(${(index + 1) / trail.length})`,
          }}
        />
      ))}

      {/* Main cursor */}
      <div
        className="absolute transition-all duration-100 ease-out"
        style={{
          left: mousePosition.x - 24,
          top: mousePosition.y - 24,
          transform: isClicking ? 'scale(0.8)' : 'scale(1)',
        }}
      >
        {/* Outer glow ring */}
        <div
          className="absolute inset-0 rounded-full animate-ping"
          style={{
            width: '48px',
            height: '48px',
            background: `radial-gradient(circle, ${colors.glow} 0%, transparent 70%)`,
            animation: 'ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite',
          }}
        />

        {/* Main circle with gradient */}
        <div
          className="relative w-12 h-12 rounded-full flex items-center justify-center"
          style={{
            background: `linear-gradient(135deg, ${colors.primary} 0%, ${colors.secondary} 100%)`,
            boxShadow: `0 0 20px ${colors.glow}, 0 0 40px ${colors.glow}`,
          }}
        >
          {/* Inner animated ring */}
          <div
            className="absolute inset-1 rounded-full border-2 border-white/30 animate-spin"
            style={{
              animation: 'spin 3s linear infinite',
            }}
          />

          {/* Center icon - Flower/Star */}
          <svg 
            className="w-6 h-6 text-white relative z-10" 
            viewBox="0 0 24 24" 
            fill="currentColor"
            style={{
              filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))',
              animation: isClicking ? 'none' : 'spin 4s linear infinite',
            }}
          >
            <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z" />
            <circle cx="12" cy="12" r="3" fill="white" />
          </svg>

          {/* Orbiting particles */}
          {[0, 120, 240].map((angle, i) => (
            <div
              key={i}
              className="absolute w-2 h-2 rounded-full bg-white"
              style={{
                top: '50%',
                left: '50%',
                transform: `rotate(${angle}deg) translateX(20px)`,
                animation: `orbit 2s linear infinite`,
                animationDelay: `${i * 0.3}s`,
                boxShadow: '0 0 10px rgba(255,255,255,0.8)',
              }}
            />
          ))}
        </div>

        {/* Click ripple effect */}
        {isClicking && (
          <div
            className="absolute inset-0 rounded-full border-4 animate-ping"
            style={{
              width: '48px',
              height: '48px',
              borderColor: colors.primary,
              animation: 'ping 0.5s cubic-bezier(0, 0, 0.2, 1)',
            }}
          />
        )}
      </div>

      <style jsx>{`
        @keyframes ping {
          75%, 100% {
            transform: scale(2);
            opacity: 0;
          }
        }
        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }
        @keyframes orbit {
          to {
            transform: rotate(360deg) translateX(20px);
          }
        }
      `}</style>
    </div>
  );
}