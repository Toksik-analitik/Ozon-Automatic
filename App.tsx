import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Package, Calculator, RotateCcw, AlertCircle, Save, Download, Upload, X, FileUp, FileDown } from 'lucide-react';
import { INITIAL_CLUSTERS } from './constants';
import { ClusterData, SummaryStats } from './types';
import { ClusterRow } from './components/ClusterRow';
import { Summary } from './components/Summary';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

// Simple CSV Parser to handle quotes and commas
const parseCSV = (text: string): string[][] => {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentField += '"';
        i++; // skip escaped quote
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentField += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        currentRow.push(currentField.trim());
        currentField = '';
      } else if (char === '\n' || char === '\r') {
        if (currentField || currentRow.length > 0) {
          currentRow.push(currentField.trim());
        }
        if (currentRow.length > 0) rows.push(currentRow);
        currentRow = [];
        currentField = '';
        if (char === '\r' && nextChar === '\n') i++; // Handle CRLF
      } else {
        currentField += char;
      }
    }
  }
  // Flush last field/row
  if (currentField || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.length > 0) rows.push(currentRow);
  }
  return rows;
};

// Helper to clean number strings (e.g. "1 556" -> 1556)
const parseNumber = (str: string): number => {
  if (!str) return 0;
  // Remove non-digits and parse
  const cleaned = str.replace(/\D/g, '');
  return parseInt(cleaned, 10) || 0;
};

function App() {
  const [clusters, setClusters] = useState<ClusterData[]>(() => 
    INITIAL_CLUSTERS.map(c => ({ ...c, ordersToMove: 0 }))
  );
  
  const [globalTarget, setGlobalTarget] = useState<string>('');
  const [isCalculated, setIsCalculated] = useState(false);
  const [stats, setStats] = useState<SummaryStats | null>(null);
  const [hasSavedData, setHasSavedData] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem('ozonOptimizerData');
    if (saved) setHasSavedData(true);
  }, []);

  const saveData = () => {
    try {
      const dataToSave = {
        clusters,
        globalTarget,
        isCalculated,
        stats
      };
      localStorage.setItem('ozonOptimizerData', JSON.stringify(dataToSave));
      setHasSavedData(true);
      alert('Данные успешно сохранены!');
    } catch (e) {
      alert('Ошибка при сохранении данных');
    }
  };

  const loadData = () => {
    try {
      const saved = localStorage.getItem('ozonOptimizerData');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.clusters) setClusters(parsed.clusters);
        if (parsed.globalTarget !== undefined) setGlobalTarget(parsed.globalTarget);
        if (parsed.isCalculated !== undefined) setIsCalculated(parsed.isCalculated);
        if (parsed.stats !== undefined) setStats(parsed.stats);
        alert('Данные успешно загружены!');
      }
    } catch (e) {
      alert('Ошибка при загрузке данных');
    }
  };

  const exportResults = () => {
    if (!isCalculated) {
      alert('Нет рассчитанных данных для экспорта. Пожалуйста, выполните расчет.');
      return;
    }

    // Define headers
    const headers = [
      'Кластер',
      'Текущее ср. время (ч)',
      'Текущее кол-во заказов',
      'Целевое ср. время (ч)',
      'Необходимо перевести на 28ч (шт)'
    ];

    // Map data to rows
    // Using semicolon delimiter for better compatibility with RU Excel
    const rows = clusters.map(cluster => {
      return [
        `"${cluster.name}"`, // Wrap text in quotes
        cluster.currentAvgTime.toString().replace('.', ','), // Replace dot with comma for RU locale
        cluster.currentOrders,
        cluster.targetAvgTime.toString().replace('.', ','),
        Math.ceil(cluster.ordersToMove)
      ].join(';');
    });

    // Combine with BOM for UTF-8 support (helps Excel open Cyrillic correctly)
    const csvContent = '\uFEFF' + [headers.join(';'), ...rows].join('\n');

    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `ozon_optimization_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const rows = parseCSV(text);

      if (rows.length < 2) {
        alert('Ошибка: Файл пуст или имеет неверный формат.');
        return;
      }

      // Assume header is first row
      const header = rows[0].map(h => h.replace(/^"|"$/g, '').trim()); // Clean extra quotes if parser left any
      
      // Find "Total Orders" column index (usually "Заказано товаров по всем кластерам")
      const totalColIndex = header.findIndex(h => h.toLowerCase().includes('заказано') || h.toLowerCase().includes('всего'));
      
      if (totalColIndex === -1) {
        alert('Ошибка: Не найдена колонка "Заказано товаров по всем кластерам".');
        return;
      }

      // Create a map of updated orders
      const updates = new Map<string, number>();
      
      rows.forEach((row, index) => {
        if (index === 0) return; // Skip header
        
        const clusterName = row[0]; // Row cluster name
        if (!clusterName) return;

        // Find matching cluster in our app state
        // We use loose matching to handle slight differences if any, but names should match well
        const appCluster = INITIAL_CLUSTERS.find(c => c.name.toLowerCase() === clusterName.toLowerCase());
        
        if (appCluster) {
          const totalOrders = parseNumber(row[totalColIndex]);
          
          // Find column index for the SAME cluster (Intra-cluster orders)
          const intraClusterColIndex = header.findIndex(h => h.toLowerCase() === clusterName.toLowerCase());
          
          let intraOrders = 0;
          if (intraClusterColIndex !== -1 && row[intraClusterColIndex]) {
            intraOrders = parseNumber(row[intraClusterColIndex]);
          }

          // Orders leaving the cluster = Total - Intra
          const externalOrders = Math.max(0, totalOrders - intraOrders);
          
          updates.set(appCluster.id, externalOrders);
        }
      });

      // Update state
      setClusters(prev => prev.map(c => {
        if (updates.has(c.id)) {
          return { ...c, currentOrders: updates.get(c.id)! };
        }
        return c;
      }));

      setIsUploadModalOpen(false);
      alert(`Успешно обновлены данные для ${updates.size} кластеров.`);
      // Reset calculation
      setIsCalculated(false);
      setStats(null);

    } catch (error) {
      console.error(error);
      alert('Ошибка при чтении файла.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Apply global target to all rows (helper)
  const applyGlobalTarget = () => {
    const target = parseFloat(globalTarget);
    if (!isNaN(target) && target > 0) {
      setClusters(prev => prev.map(c => ({
        ...c,
        targetAvgTime: Math.max(28, Math.min(c.currentAvgTime, target)) // Ensure reasonable target
      })));
      setIsCalculated(false);
    }
  };

  const handleRowChange = useCallback((id: string, field: keyof ClusterData, value: number) => {
    setClusters(prev => prev.map(c => 
      c.id === id ? { ...c, [field]: value } : c
    ));
    setIsCalculated(false);
  }, []);

  const calculate = () => {
    let totalCurrentWeighted = 0;
    let totalTargetWeighted = 0;
    let totalOrders = 0;
    let totalMove = 0;

    const newClusters = clusters.map(cluster => {
      // Logic from prompt requirements:
      // Orders28h = (CurrentTime - TargetTime) * Orders / (CurrentTime - 28)
      // Note: We use (CurrentTime - 28) in denominator to avoid negative results when Target > 28.
      // This calculates how many orders need to shift to 28h to pull the average down to Target.
      
      let ordersToMove = 0;
      
      if (cluster.currentOrders > 0 && cluster.targetAvgTime < cluster.currentAvgTime && cluster.currentAvgTime > 28) {
        // Valid optimization scenario
        const numerator = (cluster.currentAvgTime - cluster.targetAvgTime) * cluster.currentOrders;
        const denominator = cluster.currentAvgTime - 28;
        
        ordersToMove = numerator / denominator;
        
        // Cap at total orders (can't move more than 100%)
        if (ordersToMove > cluster.currentOrders) {
          ordersToMove = cluster.currentOrders; 
          // In reality this means target is impossible even with 100% at 28h
        }
      } else {
        ordersToMove = 0;
      }

      totalOrders += cluster.currentOrders;
      totalCurrentWeighted += (cluster.currentAvgTime * cluster.currentOrders);
      // For new weighted avg, we use the Target Time as the achieved time for that cluster
      // (Assuming the move of orders achieves this target)
      totalTargetWeighted += (cluster.targetAvgTime * cluster.currentOrders);
      totalMove += ordersToMove;

      return { ...cluster, ordersToMove };
    });

    setClusters(newClusters);
    
    if (totalOrders > 0) {
      const currentAvg = totalCurrentWeighted / totalOrders;
      const newAvg = totalTargetWeighted / totalOrders;
      
      setStats({
        currentWeightedAvg: currentAvg,
        newWeightedAvg: newAvg,
        improvementHours: currentAvg - newAvg,
        improvementPercent: ((currentAvg - newAvg) / currentAvg) * 100,
        totalOrders,
        totalOrdersToMove: totalMove
      });
    } else {
      setStats({
        currentWeightedAvg: 0,
        newWeightedAvg: 0,
        improvementHours: 0,
        improvementPercent: 0,
        totalOrders: 0,
        totalOrdersToMove: 0
      });
    }

    setIsCalculated(true);
  };

  const reset = () => {
    if (window.confirm('Вы уверены, что хотите сбросить все данные?')) {
      setClusters(INITIAL_CLUSTERS.map(c => ({ ...c, ordersToMove: 0 })));
      setGlobalTarget('');
      setIsCalculated(false);
      setStats(null);
    }
  };

  const totalOrders = clusters.reduce((acc, curr) => acc + curr.currentOrders, 0);

  return (
    <div className="min-h-screen bg-slate-50 pb-32">
      
      {/* Upload Modal */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 relative animate-fade-in-up">
            <button 
              onClick={() => setIsUploadModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X size={20} />
            </button>
            
            <div className="flex flex-col items-center text-center mb-6">
              <div className="bg-blue-100 p-3 rounded-full text-blue-600 mb-4">
                <FileUp size={32} />
              </div>
              <h2 className="text-xl font-bold text-slate-900 mb-2">Загрузка отчета</h2>
              <p className="text-sm text-slate-500">
                Загрузите CSV файл с матрицей заказов.<br/>
                Система автоматически вычтет внутрикластерные заказы и заполнит поле "Заказы".
              </p>
            </div>

            <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 mb-6 text-xs text-left text-slate-600 space-y-2">
              <p className="font-semibold">Требования к формату:</p>
              <ul className="list-disc pl-4 space-y-1">
                <li>Формат файла: CSV</li>
                <li>Строки: Кластеры отгрузки</li>
                <li>Столбцы: Кластеры назначения</li>
                <li>Наличие колонки "Заказано товаров по всем кластерам"</li>
              </ul>
            </div>

            <div className="flex gap-3">
              <button 
                onClick={() => setIsUploadModalOpen(false)}
                className="flex-1 py-2.5 px-4 border border-slate-300 rounded-lg text-slate-700 font-medium hover:bg-slate-50 transition-colors"
              >
                Отмена
              </button>
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 py-2.5 px-4 bg-blue-600 rounded-lg text-white font-medium hover:bg-blue-700 shadow-md transition-colors flex items-center justify-center gap-2"
              >
                <Upload size={18} />
                Выбрать файл
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hidden File Input */}
      <input 
        type="file" 
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept=".csv,.txt"
        className="hidden"
      />

      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="bg-blue-600 p-2 rounded-lg text-white">
                <Package size={24} />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">Ozon Delivery Optimizer</h1>
                <p className="text-sm text-slate-500">Калькулятор оптимизации логистики</p>
              </div>
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <button
                onClick={() => setIsUploadModalOpen(true)}
                className="flex items-center gap-2 px-3 py-2 bg-slate-100 text-slate-700 rounded-lg border border-slate-200 hover:bg-slate-200 hover:border-slate-300 transition-all text-sm font-medium h-[42px]"
                title="Загрузить отчет из CSV"
              >
                <FileUp size={16} />
                <span className="hidden sm:inline">Загрузить отчет</span>
              </button>

              <div className="flex flex-col">
                <label className="text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wider">
                  Единая цель (часы)
                </label>
                <div className="flex">
                  <input 
                    type="number"
                    value={globalTarget}
                    onChange={(e) => setGlobalTarget(e.target.value)}
                    placeholder="Например: 40"
                    className="w-32 px-3 py-2 border border-slate-300 rounded-l-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm bg-white text-slate-900 placeholder:text-slate-400"
                  />
                  <button 
                    onClick={applyGlobalTarget}
                    className="px-3 py-2 bg-slate-100 border border-l-0 border-slate-300 text-slate-600 hover:bg-slate-200 rounded-r-lg text-sm font-medium transition-colors"
                  >
                    Применить
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Helper Note */}
        {totalOrders === 0 && (
          <div className="mb-6 bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-blue-800">
              Загрузите отчет с данными или вручную введите количество заказов для кластеров и установите целевое время доставки, чтобы рассчитать необходимое перераспределение заказов.
            </p>
          </div>
        )}

        {/* Data Table */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider sticky left-0 bg-slate-50 z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)] md:shadow-none md:static">
                    Кластер
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider text-center">
                    Текущее (ч)
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider text-center">
                    Заказы (шт)
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider text-center">
                    Цель (ч)
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">
                    В 28ч (шт)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {clusters.map((cluster) => (
                  <ClusterRow 
                    key={cluster.id} 
                    data={cluster} 
                    onChange={handleRowChange}
                    isCalculated={isCalculated}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Results */}
        {isCalculated && stats && (
          <div className="space-y-8 mt-8">
            <Summary stats={stats} />
            
            {/* Chart */}
            <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-6 animate-fade-in-up">
              <h3 className="text-lg font-bold text-slate-900 mb-6">Сравнение среднего времени доставки (Топ 5 кластеров по объему)</h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={clusters
                      .filter(c => c.currentOrders > 0)
                      .sort((a, b) => b.currentOrders - a.currentOrders)
                      .slice(0, 5)
                    }
                    margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{fontSize: 12}} interval={0} tickFormatter={(val) => val.split(' ')[0]} />
                    <YAxis />
                    <Tooltip 
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    />
                    <Legend />
                    <Bar name="Текущее время" dataKey="currentAvgTime" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                    <Bar name="Целевое время" dataKey="targetAvgTime" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Floating Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 p-4 shadow-lg z-30">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
          
          <div className="flex gap-3 w-full sm:w-auto">
             <button 
              onClick={saveData}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-white text-slate-700 font-medium rounded-lg border border-slate-300 hover:bg-slate-50 transition-colors"
              title="Сохранить данные"
            >
              <Save size={18} />
              <span>Сохранить</span>
            </button>
            <button 
              onClick={loadData}
              disabled={!hasSavedData}
              className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 font-medium rounded-lg border transition-colors ${
                hasSavedData 
                  ? 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50' 
                  : 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed'
              }`}
              title="Загрузить данные"
            >
              <Download size={18} />
              <span>Загрузить</span>
            </button>
             <button 
              onClick={exportResults}
              disabled={!isCalculated}
              className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 font-medium rounded-lg border transition-colors ${
                isCalculated
                  ? 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50' 
                  : 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed'
              }`}
              title="Экспорт в CSV"
            >
              <FileDown size={18} />
              <span>Экспорт</span>
            </button>
          </div>

          <div className="flex gap-3 w-full sm:w-auto">
            <button 
              onClick={reset}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-2 bg-white text-slate-700 font-medium rounded-lg border border-slate-300 hover:bg-slate-50 transition-colors"
            >
              <RotateCcw size={18} />
              Сброс
            </button>
            <button 
              onClick={calculate}
              className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-8 py-2 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 shadow-md transition-colors ${
                totalOrders === 0 ? 'opacity-50 cursor-not-allowed' : ''
              }`}
              disabled={totalOrders === 0}
            >
              <Calculator size={18} />
              Рассчитать
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;