import React, { useState, useEffect } from 'react';
import Lottie from 'lottie-react';
import pako from 'pako';

interface StickerPlayerProps {
  base64Data: string;
  className?: string;
  isPaused?: boolean;
}

export function StickerPlayer({ base64Data, className, isPaused = false }: StickerPlayerProps) {
  const [animationData, setAnimationData] = useState<any>(null);
  const [error, setError] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;
    
    try {
      // Decode base64 to Uint8Array
      const binaryString = atob(base64Data);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      
      // Decompress gzip
      const decompressed = pako.inflate(bytes, { to: 'string' });
      
      // Parse JSON
      const json = JSON.parse(decompressed);
      
      if (isMounted) {
        setAnimationData(json);
      }
    } catch (e) {
      console.error('Failed to parse sticker data', e);
      if (isMounted) {
        setError(true);
      }
    }
    
    return () => {
      isMounted = false;
    };
  }, [base64Data]);

  if (error) {
    return (
      <div className={`flex items-center justify-center bg-destructive/10 text-destructive text-xs font-mono rounded-lg ${className}`}>
        Failed to load
      </div>
    );
  }

  if (!animationData) {
    return (
      <div className={`animate-pulse bg-muted rounded-lg ${className}`}></div>
    );
  }

  return (
    <Lottie 
      animationData={animationData} 
      loop={true} 
      autoplay={!isPaused}
      className={className}
    />
  );
}
