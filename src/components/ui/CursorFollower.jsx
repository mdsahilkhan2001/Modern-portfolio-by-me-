 import React, { useState, useEffect, useRef } from 'react';

export default function MagicalCursor() {
  const [mousePosition, setMousePosition] = useState({ x: -100, y: -100 });
  const [cursorPosition, setCursorPosition] = useState({ x: -100, y: -100 });
  const [velocity, setVelocity] = useState({ x: 0, y: 0 });
  const [isVisible, setIsVisible] = useState(false);
  const [isClicking, setIsClicking] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const [trail, setTrail] = useState([]);
  const [particles, setParticles] = useState([]);
  const [rings, setRings] = useState([]);
  const [theme, setTheme] = useState('light');
  const [pulsePhase, setPulsePhase] = useState(0);

  // Hide default cursor
  useEffect(() => {
    document.body.style.cursor = 'none';
    const style = document.createElement('style');
    style.innerHTML = `
      *, *::before, *::after {
        cursor: none !important;
      }
      a, button {
        cursor: none !important;
      }
    `;
    document.head.appendChild(style);
    
    return () => {
      document.body.style.cursor = 'auto';
      style.remove();
    };
  }, []);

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

  // Pulse animation
  useEffect(() => {
    const interval = setInterval(() => {
      setPulsePhase(prev => (prev + 1) % 100);
    }, 30);
    return () => clearInterval(interval);
  }, []);

  // Smooth cursor following
  useEffect(() => {
    let animationId;
    
    const smoothFollow = () => {
      setCursorPosition(prev => {
        const dx = mousePosition.x - prev.x;
        const dy = mousePosition.y - prev.y;
        
        const newX = prev.x + dx * 0.15;
        const newY = prev.y + dy * 0.15;
        
        setVelocity({
          x: newX - prev.x,
          y: newY - prev.y
        });
        
        return { x: newX, y: newY };
      });
      
      animationId = requestAnimationFrame(smoothFollow);
    };
    
    animationId = requestAnimationFrame(smoothFollow);
    return () => cancelAnimationFrame(animationId);
  }, [mousePosition]);

  // Mouse tracking
  useEffect(() => {
    const updateMousePosition = (e) => {
      setMousePosition({ x: e.clientX, y: e.clientY });
      setIsVisible(true);
      
      // Enhanced trail
      setTrail(prev => {
        const newTrail = [...prev, { 
          x: e.clientX, 
          y: e.clientY, 
          id: Date.now() + Math.random(),
          vx: velocity.x,
          vy: velocity.y
        }];
        return newTrail.slice(-25);
      });

      // Continuous particles
      if (Math.random() > 0.6) {
        setParticles(prev => [...prev, {
          id: Date.now() + Math.random(),
          x: e.clientX + (Math.random() - 0.5) * 40,
          y: e.clientY + (Math.random() - 0.5) * 40,
          vx: (Math.random() - 0.5) * 2,
          vy: (Math.random() - 0.5) * 2 - 1,
          size: Math.random() * 4 + 2,
          life: 0,
          rotation: Math.random() * 360,
          type: Math.floor(Math.random() * 3)
        }]);
      }

      // Check hovering
      const target = e.target;
      const isInteractive = target.tagName === 'A' || 
                           target.tagName === 'BUTTON' || 
                           target.onclick || 
                           target.style.cursor === 'pointer' ||
                           window.getComputedStyle(target).cursor === 'pointer';
      setIsHovering(isInteractive);
    };

    const handleMouseDown = (e) => {
      setIsClicking(true);
      
      // Create expanding rings
      setRings(prev => [...prev, {
        id: Date.now(),
        x: e.clientX,
        y: e.clientY,
        size: 0
      }]);
      
      // Explosion particles
      const explosion = Array.from({ length: 20 }, (_, i) => ({
        id: Date.now() + Math.random(),
        x: e.clientX,
        y: e.clientY,
        angle: (i * 360) / 20,
        distance: 0,
        size: Math.random() * 5 + 3,
        life: 0,
        rotation: Math.random() * 360,
        type: Math.floor(Math.random() * 3)
      }));
      
      setParticles(prev => [...prev, ...explosion]);
    };

    const handleMouseUp = () => setIsClicking(false);
    const handleMouseLeave = () => {
      setIsVisible(false);
      setIsClicking(false);
      setIsHovering(false);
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
  }, [velocity]);

  // Animate particles
  useEffect(() => {
    if (particles.length === 0) return;

    const animate = () => {
      setParticles(prev => 
        prev.map(p => {
          let newX = p.x + p.vx;
          let newY = p.y + p.vy - 0.5;
          
          if (p.distance !== undefined) {
            const radian = (p.angle * Math.PI) / 180;
            const dist = p.distance + 5;
            newX = p.x + Math.cos(radian) * dist;
            newY = p.y + Math.sin(radian) * dist;
            return { ...p, distance: dist, life: p.life + 1, rotation: p.rotation + 10 };
          }
          
          return {
            ...p,
            x: newX,
            y: newY,
            life: p.life + 1,
            vy: p.vy + 0.1,
            rotation: p.rotation + 5
          };
        }).filter(p => p.life < 40)
      );
    };

    const interval = setInterval(animate, 30);
    return () => clearInterval(interval);
  }, [particles.length]);

  // Animate rings
  useEffect(() => {
    if (rings.length === 0) return;

    const animate = () => {
      setRings(prev => 
        prev.map(r => ({ ...r, size: r.size + 8 }))
           .filter(r => r.size < 150)
      );
    };

    const interval = setInterval(animate, 30);
    return () => clearInterval(interval);
  }, [rings.length]);

  // Decay trail
  useEffect(() => {
    const interval = setInterval(() => {
      setTrail(prev => prev.slice(1));
    }, 40);
    return () => clearInterval(interval);
  }, []);

  const colors = theme === 'dark' 
    ? {
        primary: '#a855f7',
        secondary: '#ec4899',
        tertiary: '#f59e0b',
        accent: '#06b6d4',
        glow1: 'rgba(168, 85, 247, 0.8)',
        glow2: 'rgba(236, 72, 153, 0.6)',
        trail: 'rgba(168, 85, 247, 0.4)',
        particle: ['#a855f7', '#ec4899', '#f59e0b', '#06b6d4'],
      }
    : {
        primary: '#9333ea',
        secondary: '#db2777',
        tertiary: '#f59e0b',
        accent: '#0891b2',
        glow1: 'rgba(147, 51, 234, 0.6)',
        glow2: 'rgba(219, 39, 119, 0.5)',
        trail: 'rgba(147, 51, 234, 0.3)',
        particle: ['#9333ea', '#db2777', '#f59e0b', '#0891b2'],
      };

  if (!isVisible) return null;

  const speed = Math.sqrt(velocity.x ** 2 + velocity.y ** 2);
  const rotation = Math.atan2(velocity.y, velocity.x) * (180 / Math.PI);
  const scale = isClicking ? 0.7 : isHovering ? 1.4 : 1;
  const pulse = Math.sin(pulsePhase * 0.1) * 0.15 + 1;

  return (
    <div className="fixed inset-0 pointer-events-none z-[9999]">
      {/* Enhanced glowing trail */}
      {trail.map((pos, index) => {
        const progress = (index + 1) / trail.length;
        const size = 6 + progress * 18;
        const hue = (index * 15) % 360;
        
        return (
          <div
            key={pos.id}
            className="absolute rounded-full"
            style={{
              left: pos.x - size / 2,
              top: pos.y - size / 2,
              width: `${size}px`,
              height: `${size}px`,
              background: `radial-gradient(circle, ${colors.trail} 0%, transparent 70%)`,
              opacity: progress * 0.7,
              transform: `scale(${progress})`,
              filter: `hue-rotate(${hue}deg) blur(${2 - progress}px)`,
            }}
          />
        );
      })}

      {/* Particles */}
      {particles.map(particle => {
        const opacity = 1 - particle.life / 40;
        const particleColor = colors.particle[particle.type % colors.particle.length];
        
        return (
          <div
            key={particle.id}
            className="absolute"
            style={{
              left: particle.x,
              top: particle.y,
              width: `${particle.size}px`,
              height: `${particle.size}px`,
              opacity: opacity,
              transform: `rotate(${particle.rotation}deg)`,
            }}
          >
            {particle.type === 0 ? (
              // Star
              <svg viewBox="0 0 24 24" fill={particleColor} style={{
                filter: `drop-shadow(0 0 4px ${particleColor})`,
              }}>
                <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z" />
              </svg>
            ) : particle.type === 1 ? (
              // Heart
              <svg viewBox="0 0 24 24" fill={particleColor} style={{
                filter: `drop-shadow(0 0 4px ${particleColor})`,
              }}>
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
              </svg>
            ) : (
              // Circle
              <div
                className="w-full h-full rounded-full"
                style={{
                  background: particleColor,
                  boxShadow: `0 0 8px ${particleColor}`,
                }}
              />
            )}
          </div>
        );
      })}

      {/* Click rings */}
      {rings.map(ring => {
        const opacity = 1 - ring.size / 150;
        
        return (
          <div
            key={ring.id}
            className="absolute rounded-full"
            style={{
              left: ring.x - ring.size / 2,
              top: ring.y - ring.size / 2,
              width: `${ring.size}px`,
              height: `${ring.size}px`,
              border: `3px solid ${colors.primary}`,
              opacity: opacity,
              boxShadow: `0 0 20px ${colors.glow1}`,
            }}
          />
        );
      })}

      {/* Main cursor - Crystal/Gem */}
      <div
        className="absolute"
        style={{
          left: cursorPosition.x,
          top: cursorPosition.y,
          transform: `translate(-50%, -50%) rotate(${rotation + pulsePhase * 3.6}deg) scale(${scale})`,
          transition: 'transform 0.15s ease-out',
        }}
      >
        {/* Outer glow layers */}
        <div
          className="absolute left-1/2 top-1/2"
          style={{
            width: '100px',
            height: '100px',
            transform: 'translate(-50%, -50%)',
            background: `radial-gradient(circle, ${colors.glow1} 0%, transparent 70%)`,
            animation: 'pulse 2s ease-in-out infinite',
            opacity: 0.8,
          }}
        />
        <div
          className="absolute left-1/2 top-1/2"
          style={{
            width: '80px',
            height: '80px',
            transform: 'translate(-50%, -50%)',
            background: `radial-gradient(circle, ${colors.glow2} 0%, transparent 70%)`,
            animation: 'pulse 2s ease-in-out infinite 0.5s',
            opacity: 0.6,
          }}
        />

        {/* Crystal cursor */}
        <svg
          width="50"
          height="50"
          viewBox="0 0 50 50"
          style={{
            position: 'relative',
            filter: `drop-shadow(0 0 10px ${colors.glow1}) drop-shadow(0 0 20px ${colors.glow2})`,
            transform: `scale(${pulse})`,
          }}
        >
          {/* Outer diamond shape */}
          <defs>
            <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" style={{ stopColor: colors.primary, stopOpacity: 1 }} />
              <stop offset="50%" style={{ stopColor: colors.secondary, stopOpacity: 1 }} />
              <stop offset="100%" style={{ stopColor: colors.tertiary, stopOpacity: 1 }} />
            </linearGradient>
            <radialGradient id="glow">
              <stop offset="0%" style={{ stopColor: 'white', stopOpacity: 0.9 }} />
              <stop offset="100%" style={{ stopColor: colors.accent, stopOpacity: 0 }} />
            </radialGradient>
          </defs>

          {/* Main crystal */}
          <path
            d="M 25 5 L 40 25 L 25 45 L 10 25 Z"
            fill="url(#grad1)"
            opacity="0.95"
          />
          
          {/* Crystal facets */}
          <path
            d="M 25 5 L 32.5 25 L 25 25 Z"
            fill="white"
            opacity="0.4"
          />
          <path
            d="M 25 5 L 17.5 25 L 25 25 Z"
            fill="white"
            opacity="0.3"
          />
          <path
            d="M 25 45 L 32.5 25 L 25 25 Z"
            fill="black"
            opacity="0.2"
          />
          <path
            d="M 25 45 L 17.5 25 L 25 25 Z"
            fill="black"
            opacity="0.15"
          />

          {/* Inner glow */}
          <circle
            cx="25"
            cy="25"
            r="8"
            fill="url(#glow)"
          />

          {/* Center sparkle */}
          <path
            d="M 25 20 L 26 24 L 30 25 L 26 26 L 25 30 L 24 26 L 20 25 L 24 24 Z"
            fill="white"
            opacity="0.9"
          />

          {/* Rotating outer sparkles */}
          {[0, 90, 180, 270].map((angle, i) => {
            const rad = (angle + pulsePhase * 3.6) * Math.PI / 180;
            const x = 25 + Math.cos(rad) * 15;
            const y = 25 + Math.sin(rad) * 15;
            return (
              <circle
                key={i}
                cx={x}
                cy={y}
                r="2"
                fill="white"
                opacity="0.8"
              />
            );
          })}
        </svg>

        {/* Orbiting elements */}
        {[0, 120, 240].map((angle, i) => {
          const rad = ((angle + pulsePhase * 5) * Math.PI) / 180;
          const distance = isHovering ? 35 : 28;
          const x = Math.cos(rad) * distance;
          const y = Math.sin(rad) * distance;
          
          return (
            <div
              key={i}
              className="absolute"
              style={{
                left: '50%',
                top: '50%',
                transform: `translate(-50%, -50%) translate(${x}px, ${y}px)`,
                width: '8px',
                height: '8px',
              }}
            >
              <svg viewBox="0 0 24 24" fill={colors.particle[i]} style={{
                filter: `drop-shadow(0 0 4px ${colors.particle[i]})`,
              }}>
                <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z" />
              </svg>
            </div>
          );
        })}

        {/* Click burst */}
        {isClicking && (
          <>
            <div
              className="absolute left-1/2 top-1/2 rounded-full"
              style={{
                width: '50px',
                height: '50px',
                transform: 'translate(-50%, -50%)',
                border: `4px solid ${colors.secondary}`,
                animation: 'ping 0.6s cubic-bezier(0, 0, 0.2, 1)',
              }}
            />
            <div
              className="absolute left-1/2 top-1/2 rounded-full"
              style={{
                width: '50px',
                height: '50px',
                transform: 'translate(-50%, -50%)',
                background: `radial-gradient(circle, ${colors.glow2} 0%, transparent 70%)`,
                animation: 'ping 0.4s cubic-bezier(0, 0, 0.2, 1)',
              }}
            />
          </>
        )}
      </div>

      <style jsx>{`
        @keyframes pulse {
          0%, 100% {
            opacity: 0.6;
            transform: translate(-50%, -50%) scale(1);
          }
          50% {
            opacity: 1;
            transform: translate(-50%, -50%) scale(1.2);
          }
        }
        @keyframes ping {
          0% {
            transform: translate(-50%, -50%) scale(1);
            opacity: 1;
          }
          75%, 100% {
            transform: translate(-50%, -50%) scale(3);
            opacity: 0;
          }
        }
      `}</style>
    </div>
  );
}