export interface ClusterData {
  id: string;
  name: string;
  currentAvgTime: number; // Pre-filled
  currentOrders: number; // User input
  targetAvgTime: number; // User input
  ordersToMove: number; // Calculated
}

export interface SummaryStats {
  currentWeightedAvg: number;
  newWeightedAvg: number;
  improvementHours: number;
  improvementPercent: number;
  totalOrders: number;
  totalOrdersToMove: number;
}