import React from 'react';
import { SummaryStats } from '../types';
import { ArrowDownRight, ArrowRight, Truck, Clock, BarChart3 } from 'lucide-react';

interface SummaryProps {
  stats: SummaryStats;
}

export const Summary: React.FC<SummaryProps> = ({ stats }) => {
  return (
    <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-6 mt-8 animate-fade-in">
      <div className="flex items-center gap-2 mb-6">
        <BarChart3 className="w-6 h-6 text-blue-600" />
        <h2 className="text-xl font-bold text-slate-900">Итоговая статистика</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Current Time */}
        <div className="p-4 rounded-lg bg-slate-50 border border-slate-100">
          <div className="flex items-center gap-2 text-slate-500 mb-2">
            <Clock className="w-4 h-4" />
            <span className="text-sm font-medium">Текущее среднее время</span>
          </div>
          <div className="text-3xl font-bold text-slate-700">
            {stats.currentWeightedAvg.toFixed(1)} <span className="text-sm font-normal text-slate-400">часов</span>
          </div>
        </div>

        {/* New Time */}
        <div className="p-4 rounded-lg bg-indigo-50 border border-indigo-100 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <Clock className="w-16 h-16 text-indigo-600" />
          </div>
          <div className="flex items-center gap-2 text-indigo-700 mb-2">
            <ArrowRight className="w-4 h-4" />
            <span className="text-sm font-medium">Новое среднее время</span>
          </div>
          <div className="text-3xl font-bold text-indigo-700">
            {stats.newWeightedAvg.toFixed(1)} <span className="text-sm font-normal text-indigo-400">часов</span>
          </div>
        </div>

        {/* Improvement */}
        <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-100 relative overflow-hidden">
           <div className="absolute top-0 right-0 p-4 opacity-10">
            <ArrowDownRight className="w-16 h-16 text-emerald-600" />
          </div>
          <div className="flex items-center gap-2 text-emerald-700 mb-2">
            <ArrowDownRight className="w-4 h-4" />
            <span className="text-sm font-medium">Улучшение</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-emerald-700">
              {stats.improvementHours.toFixed(1)} <span className="text-sm font-normal">ч</span>
            </span>
            <span className="text-sm font-semibold text-emerald-600 bg-emerald-100 px-2 py-0.5 rounded-full">
              {stats.improvementPercent.toFixed(1)}%
            </span>
          </div>
        </div>

        {/* Orders to Move */}
        <div className="p-4 rounded-lg bg-blue-50 border border-blue-100 relative overflow-hidden">
           <div className="absolute top-0 right-0 p-4 opacity-10">
            <Truck className="w-16 h-16 text-blue-600" />
          </div>
          <div className="flex items-center gap-2 text-blue-700 mb-2">
            <Truck className="w-4 h-4" />
            <span className="text-sm font-medium">Перевести на 28ч</span>
          </div>
          <div className="text-3xl font-bold text-blue-700">
            {Math.ceil(stats.totalOrdersToMove).toLocaleString()}
            <span className="text-sm font-normal text-blue-400 ml-1">
              / {stats.totalOrders.toLocaleString()}
            </span>
          </div>
        </div>

      </div>
    </div>
  );
};