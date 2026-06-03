'use client';

import Link from 'next/link';
import React from 'react';

interface UKTagUserProps {
  children: React.ReactNode;
  link?: string;
  className?: string;
}

export default function UKTagUser({ children, link, className = '' }: UKTagUserProps) {
  const chip = (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0',
        paddingLeft: '0',
        paddingRight: '10px',
        paddingTop: '2px',
        paddingBottom: '2px',
        borderRadius: '999px',
        background: 'linear-gradient(135deg, rgba(196,170,126,0.10) 0%, rgba(196,170,126,0.04) 100%)',
        border: '1px solid rgba(196,170,126,0.22)',
        fontSize: '0.78rem',
        fontWeight: 500,
        letterSpacing: '0.01em',
        lineHeight: 1,
        color: '#c4aa7e',
        textDecoration: 'none',
        whiteSpace: 'nowrap',
        verticalAlign: 'middle',
        transition: 'border-color 0.18s, background 0.18s, box-shadow 0.18s',
        cursor: link ? 'pointer' : 'default',
      }}
      onMouseEnter={(e) => {
        const el = e.currentTarget as HTMLSpanElement;
        el.style.borderColor = 'rgba(196,170,126,0.55)';
        el.style.background = 'linear-gradient(135deg, rgba(196,170,126,0.16) 0%, rgba(196,170,126,0.07) 100%)';
        el.style.boxShadow = '0 0 10px rgba(196,170,126,0.15)';
      }}
      onMouseLeave={(e) => {
        const el = e.currentTarget as HTMLSpanElement;
        el.style.borderColor = 'rgba(196,170,126,0.22)';
        el.style.background = 'linear-gradient(135deg, rgba(196,170,126,0.10) 0%, rgba(196,170,126,0.04) 100%)';
        el.style.boxShadow = 'none';
      }}
    >
      {/* @ badge */}
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '18px',
          height: '18px',
          borderRadius: '50%',
          background: 'rgba(196,170,126,0.15)',
          color: '#c4aa7e',
          fontSize: '0.7rem',
          fontWeight: 700,
          marginRight: '5px',
          flexShrink: 0,
          lineHeight: 1,
        }}
      >
        @
      </span>
      {children}
    </span>
  );

  if (link) {
    return (
      <Link
        href={link}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
        style={{ textDecoration: 'none', display: 'inline-flex' }}
      >
        {chip}
      </Link>
    );
  }

  return (
    <span className={className} style={{ display: 'inline-flex' }}>
      {chip}
    </span>
  );
}
