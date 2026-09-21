'use client';

import React from 'react';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  Legend,
  Tooltip,
} from 'recharts';

interface RadarPayloadItem { payload?: { subject: string }; value?: number }
const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: RadarPayloadItem[] }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg shadow-lg p-3" dir="rtl">
        <p className="font-medium text-slate-900 mb-2">{payload[0].payload?.subject}</p>
        <p className="text-sm text-slate-600">
          <span className="text-blue-600">شما: </span>
          {payload[0].value?.toFixed(1)}
        </p>
        <p className="text-sm text-slate-600">
          <span className="text-slate-500">میانگین کلاس: </span>
          {payload[1]?.value?.toFixed(1)}
        </p>
      </div>
    );
  }
  return null;
};

interface RadarData {
  subject: string;
  student: number;
  average: number;
}

interface SubjectRadarChartProps {
  data: RadarData[];
  size?: 'sm' | 'md' | 'lg';
}

export const SubjectRadarChart: React.FC<SubjectRadarChartProps> = ({ data, size = 'md' }) => {
  const heightConfig = {
    sm: 250,
    md: 350,
    lg: 450,
  };

  return (
    <div className="w-full" dir="rtl">
      <ResponsiveContainer width="100%" height={heightConfig[size]}>
        <RadarChart data={data}>
          <PolarGrid stroke="#e2e8f0" />
          <PolarAngleAxis
            dataKey="subject"
            tick={{ fill: '#64748b', fontSize: 12 }}
            className="text-xs"
          />
          <PolarRadiusAxis
            angle={90}
            domain={[0, 20]}
            tick={{ fill: '#94a3b8', fontSize: 10 }}
          />
          <Radar
            name="شما"
            dataKey="student"
            stroke="#3b82f6"
            fill="#3b82f6"
            fillOpacity={0.3}
            strokeWidth={2}
          />
          <Radar
            name="میانگین کلاس"
            dataKey="average"
            stroke="#94a3b8"
            fill="#94a3b8"
            fillOpacity={0.1}
            strokeWidth={2}
            strokeDasharray="5 5"
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            wrapperStyle={{ paddingTop: '20px' }}
            iconType="circle"
            formatter={(value) => (
              <span className="text-sm text-slate-600">{value}</span>
            )}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
};

