import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useDeliveryPartner, WasteType } from './useDeliveryPartner';
import { startOfWeek, endOfWeek, format, subDays, eachDayOfInterval } from 'date-fns';

export interface DailyPickupData {
  date: string;
  completed: number;
  picked: number;
}

export interface WasteTypeData {
  name: string;
  value: number;
  fill: string;
  type: WasteType;
}

export interface WeeklyPerformance {
  week: string;
  pickups: number;
  rating: number;
}

const WASTE_TYPE_COLORS: Record<WasteType, string> = {
  plastic: 'hsl(var(--chart-1))',
  paper: 'hsl(var(--chart-2))',
  glass: 'hsl(var(--chart-3))',
  metal: 'hsl(var(--chart-4))',
  organic: 'hsl(var(--chart-5))',
  e_waste: 'hsl(var(--primary))',
  mixed: 'hsl(var(--muted-foreground))',
};

export function useDeliveryAnalytics() {
  const { data: partner } = useDeliveryPartner();

  return useQuery({
    queryKey: ['delivery-analytics', partner?.id],
    queryFn: async () => {
      if (!partner) return null;

      const { data: pickups, error } = await supabase
        .from('pickups')
        .select('status, waste_type, delivered_at, picked_at, created_at, scheduled_date')
        .eq('delivery_partner_id', partner.id);

      if (error) throw error;

      const allPickups = pickups || [];

      // Daily pickups for last 7 days
      const last7Days = eachDayOfInterval({
        start: subDays(new Date(), 6),
        end: new Date(),
      });

      const dailyData: DailyPickupData[] = last7Days.map((day) => {
        const dateStr = format(day, 'yyyy-MM-dd');
        const dayPickups = allPickups.filter((p) => {
          const pickupDate = p.delivered_at?.split('T')[0] || p.picked_at?.split('T')[0];
          return pickupDate === dateStr;
        });

        return {
          date: format(day, 'EEE'),
          completed: dayPickups.filter((p) => p.status === 'delivered').length,
          picked: dayPickups.filter((p) => p.status === 'picked').length,
        };
      });

      // Waste type breakdown
      const wasteTypeCounts: Record<string, number> = {};
      allPickups.forEach((p) => {
        wasteTypeCounts[p.waste_type] = (wasteTypeCounts[p.waste_type] || 0) + 1;
      });

      const wasteTypeData: WasteTypeData[] = Object.entries(wasteTypeCounts).map(([type, count]) => ({
        name: type.replace('_', '-'),
        value: count,
        fill: WASTE_TYPE_COLORS[type as WasteType] || 'hsl(var(--muted))',
        type: type as WasteType,
      }));

      // Performance metrics
      const completedPickups = allPickups.filter((p) => p.status === 'delivered');
      const totalPickups = allPickups.length;
      const completionRate = totalPickups > 0 ? Math.round((completedPickups.length / totalPickups) * 100) : 0;

      // Average pickups per day (last 30 days)
      const last30Days = subDays(new Date(), 30);
      const recentPickups = completedPickups.filter((p) => {
        const date = new Date(p.delivered_at || p.created_at);
        return date >= last30Days;
      });
      const avgPerDay = Math.round((recentPickups.length / 30) * 10) / 10;

      return {
        dailyData,
        wasteTypeData,
        metrics: {
          totalCompleted: completedPickups.length,
          completionRate,
          avgPerDay,
          rating: partner.rating || 5.0,
        },
      };
    },
    enabled: !!partner,
  });
}
