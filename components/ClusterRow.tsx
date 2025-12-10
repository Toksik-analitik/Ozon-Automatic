import React from 'react';
import { ClusterData } from '../types';

interface ClusterRowProps {
  data: ClusterData;
  onChange: (id: string, field: keyof ClusterData, value: number) => void;
  isCalculated: boolean;
}

export const ClusterRow: React.FC<ClusterRowProps> = ({ data, onChange, isCalculated }) => {
  const isTargetInvalid = data.targetAvgTime >= data.currentAvgTime && data.currentAvgTime > 28;
  const isImpossible = data.targetAvgTime <= 28 && data.currentAvgTime > 28;
  
  // Highlight row if orders > 0 but no improvement possible or target unrealistic
  const rowStatusClass = (data.currentOrders > 0 && isTargetInvalid) 
    ? 'bg-orange-50' 
    : (data.currentOrders > 0 && isImpossible) 
      ? 'bg-red-50' 
      : 'hover:bg-slate-50';

  return (
    <tr className={`border-b border-slate-200 transition-colors ${rowStatusClass}`}>
      <td className="px-4 py-3 text-sm font-medium text-slate-900 sticky left-0 bg-inherit z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)] md:shadow-none md:static">
        {data.name}
      </td>
      <td className="px-4 py-3 text-center">
        <input
          type="number"
          min="0"
          step="0.1"
          value={data.currentAvgTime || ''}
          onChange={(e) => onChange(data.id, 'currentAvgTime', parseFloat(e.target.value) || 0)}
          className="w-24 px-2 py-1 text-sm border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-right shadow-sm bg-white text-slate-900 placeholder:text-slate-400"
          placeholder="0"
        />
      </td>
      <td className="px-4 py-3 text-center">
        <input
          type="number"
          min="0"
          value={data.currentOrders || ''}
          onChange={(e) => onChange(data.id, 'currentOrders', Math.max(0, parseInt(e.target.value) || 0))}
          className="w-24 px-2 py-1 text-sm border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-right shadow-sm bg-white text-slate-900 placeholder:text-slate-400"
          placeholder="0"
        />
      </td>
      <td className="px-4 py-3 text-center">
        <input
          type="number"
          min="28"
          max={data.currentAvgTime}
          value={data.targetAvgTime || ''}
          onChange={(e) => onChange(data.id, 'targetAvgTime', Math.max(0, parseFloat(e.target.value) || 0))}
          className={`w-24 px-2 py-1 text-sm border rounded focus:ring-2 text-right shadow-sm placeholder:text-slate-400 ${
            isTargetInvalid ? 'border-orange-300 bg-orange-50 text-orange-900' : 
            isImpossible ? 'border-red-300 bg-red-50 text-red-900' : 'border-slate-300 focus:ring-blue-500 bg-white text-slate-900'
          }`}
        />
      </td>
      <td className="px-4 py-3 text-sm text-right font-semibold text-slate-700">
        {isCalculated ? (
          <span className={data.ordersToMove > 0 ? "text-blue-600" : "text-slate-400"}>
            {data.ordersToMove > 0 ? Math.ceil(data.ordersToMove).toLocaleString() : '—'}
          </span>
        ) : (
          <span className="text-slate-300">—</span>
        )}
      </td>
    </tr>
  );
};