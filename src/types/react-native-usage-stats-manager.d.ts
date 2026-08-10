declare module "@brighthustle/react-native-usage-stats-manager" {
  export interface UsageStatsEntry {
    appName?: string;
    isSystem?: boolean;
    totalTimeInForeground?: number;
  }

  export function checkForPermission(): Promise<boolean>;
  export function showUsageAccessSettings(packageName: string): void;
  export function queryAndAggregateUsageStats(
    startTime: number,
    endTime: number,
  ): Promise<Record<string, UsageStatsEntry>>;
}
