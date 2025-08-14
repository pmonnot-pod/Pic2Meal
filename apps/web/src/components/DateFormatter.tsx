"use client";

import { useState, useEffect } from 'react';

interface DateFormatterProps {
  dateString: string;
  fallback?: string;
}

export function DateFormatter({ dateString, fallback = "recently" }: DateFormatterProps) {
  const [formattedDate, setFormattedDate] = useState<string>(fallback);

  useEffect(() => {
    try {
      const date = new Date(dateString);
      if (!isNaN(date.getTime())) {
        setFormattedDate(date.toLocaleDateString(undefined, { 
          year: 'numeric', 
          month: 'long', 
          day: '2-digit' 
        }));
      }
    } catch (error) {
      console.warn('Failed to format date:', dateString, error);
    }
  }, [dateString]);

  return <span>{formattedDate}</span>;
}
