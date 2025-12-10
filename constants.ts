import { ClusterData } from './types';

export const INITIAL_CLUSTERS: Omit<ClusterData, 'ordersToMove'>[] = [
  { id: '1', name: 'Москва, МО и Дальние регионы', currentAvgTime: 42, currentOrders: 0, targetAvgTime: 40 },
  { id: '2', name: 'Санкт-Петербург и СЗО', currentAvgTime: 43, currentOrders: 0, targetAvgTime: 41 },
  { id: '3', name: 'Новосибирск', currentAvgTime: 63, currentOrders: 0, targetAvgTime: 60 },
  { id: '4', name: 'Краснодар', currentAvgTime: 54, currentOrders: 0, targetAvgTime: 50 },
  { id: '5', name: 'Екатеринбург', currentAvgTime: 53, currentOrders: 0, targetAvgTime: 50 },
  { id: '6', name: 'Дальний Восток', currentAvgTime: 62, currentOrders: 0, targetAvgTime: 58 },
  { id: '7', name: 'Тюмень', currentAvgTime: 52, currentOrders: 0, targetAvgTime: 49 },
  { id: '8', name: 'Ярославль', currentAvgTime: 42, currentOrders: 0, targetAvgTime: 40 },
  { id: '9', name: 'Уфа', currentAvgTime: 47, currentOrders: 0, targetAvgTime: 45 },
  { id: '10', name: 'Ростов', currentAvgTime: 45, currentOrders: 0, targetAvgTime: 43 },
  { id: '11', name: 'Воронеж', currentAvgTime: 52, currentOrders: 0, targetAvgTime: 49 },
  { id: '12', name: 'Казань', currentAvgTime: 46, currentOrders: 0, targetAvgTime: 44 },
  { id: '13', name: 'Пермь', currentAvgTime: 52, currentOrders: 0, targetAvgTime: 49 },
  { id: '14', name: 'Кавказ', currentAvgTime: 48, currentOrders: 0, targetAvgTime: 45 },
  { id: '15', name: 'Саратов', currentAvgTime: 43, currentOrders: 0, targetAvgTime: 41 },
  { id: '16', name: 'Самара', currentAvgTime: 41, currentOrders: 0, targetAvgTime: 39 },
  { id: '17', name: 'Омск', currentAvgTime: 105, currentOrders: 0, targetAvgTime: 90 },
  { id: '18', name: 'Тверь', currentAvgTime: 45, currentOrders: 0, targetAvgTime: 43 },
  { id: '19', name: 'Казахстан', currentAvgTime: 28, currentOrders: 0, targetAvgTime: 28 },
];