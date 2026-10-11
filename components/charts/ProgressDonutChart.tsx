'use client';

import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { ProgressStats } from '@/types';

interface TooltipPayloadItem { name: string; value: number }
const CustomTooltip = ({ active, payload, total }: { active?: boolean; payload?: TooltipPayloadItem[]; total: number }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg shadow-lg p-3" dir="rtl">
        <p className="font-medium text-slate-900">{payload[0].name}</p>
        <p className="text-sm text-slate-600">
          {payload[0].value} مبحث ({Math.round((payload[0].value / total) * 100)}%)
        </p>
      </div>
    );
  }
  return null;
};

interface ProgressDonutChartProps {
  stats: ProgressStats;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showLegend?: boolean;
  showCenterText?: boolean;
}

const COLORS = {
  completed: '#10b981', // emerald-500
  inProgress: '#3b82f6', // blue-500
  pending: '#94a3b8', // slate-400
  needsPractice: '#f59e0b', // amber-500
};

export const ProgressDonutChart: React.FC<ProgressDonutChartProps> = ({
  stats,
  size = 'md',
  showLegend = true,
  showCenterText = true,
}) => {
  const data = [
    { name: 'تکمیل شده', value: stats.completed, color: COLORS.completed },
    { name: 'در حال انجام', value: stats.inProgress, color: COLORS.inProgress },
    { name: 'در صف', value: stats.pending, color: COLORS.pending },
    { name: 'نیاز به تمرین', value: stats.needsPractice, color: COLORS.needsPractice },
  ].filter((item) => item.value > 0);

  const total = stats.total || 1;
  const completedPercent = Math.round((stats.completed / total) * 100);

  const sizeConfig = {
    xs: { outerRadius: 22, innerRadius: 16, fontSize: '10px', height: 56 },
    sm: { outerRadius: 60, innerRadius: 40, fontSize: '14px', height: 150 },
    md: { outerRadius: 80, innerRadius: 55, fontSize: '18px', height: 250 },
    lg: { outerRadius: 100, innerRadius: 70, fontSize: '24px', height: 350 },
  };

  const config = sizeConfig[size];
  const chartHeight = config.height;

  return (
    <div className="w-full" dir="rtl" style={size === 'xs' ? { width: chartHeight, height: chartHeight } : undefined}>
      <ResponsiveContainer width="100%" height={chartHeight}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            labelLine={false}
            outerRadius={config.outerRadius}
            innerRadius={config.innerRadius}
            fill="#8884d8"
            dataKey="value"
            startAngle={90}
            endAngle={-270}
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          {size !== 'xs' && <Tooltip content={<CustomTooltip total={total} />} />}
          {showCenterText && (
            <text
              x="50%"
              y="50%"
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-slate-900 font-bold"
              style={{ fontSize: config.fontSize }}
            >
              {completedPercent}%
            </text>
          )}
        </PieChart>
      </ResponsiveContainer>
      {showLegend && size !== 'xs' && (
        <div className="grid grid-cols-2 gap-2 mt-4 text-xs">
          {data.map((item, index) => (
            <div key={index} className="flex items-center gap-2">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span className="text-slate-600">{item.name}</span>
              <span className="text-slate-900 font-medium">{item.value}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

