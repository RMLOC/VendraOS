import React from 'react';

interface StatsCardProps {
  title: string;
  value: string | number;
  icon?: React.ReactNode;
  color?: 'primary' | 'secondary' | 'emerald' | 'amber' | 'blue' | 'red';
  trend?: number;
}

const colorClasses = {
  primary: 'text-primary',
  secondary: 'text-foreground',
  emerald: 'text-emerald-600',
  amber: 'text-amber-600',
  blue: 'text-blue-600',
  red: 'text-destructive',
};

export const StatsCard: React.FC<StatsCardProps> = ({ title, value, icon, color = 'primary', trend }) => {
  return (
    <div className="bg-card rounded-xl border border-border p-4">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs uppercase tracking-widest opacity-60">{title}</p>
        {icon && <div className="text-2xl">{icon}</div>}
      </div>
      <div className="text-2xl font-bold">
        {typeof value === 'number' && value !== Math.floor(value) ? value.toLocaleString('pt-BR') : value}
      </div>
      {trend !== undefined && (
        <div className="text-xs opacity-60 mt-1">
          {trend > 0 ? '↑' : '↓'} {Math.abs(trend).toFixed(1)}%
        </div>
      )}
    </div>
  );
};