import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { useDeliveryAnalytics, WasteTypeData } from '@/hooks/useDeliveryAnalytics';
import { Skeleton } from '@/components/ui/skeleton';
import { TrendingUp, Target, Star, Calendar, Leaf, FileText, Wine, Cog, Apple, Cpu, Layers } from 'lucide-react';
import { WasteType } from '@/hooks/useDeliveryPartner';

const chartConfig = {
  completed: {
    label: 'Completed',
    color: 'hsl(var(--primary))',
  },
  picked: {
    label: 'Picked',
    color: 'hsl(var(--chart-2))',
  },
};

// Map waste types to icons
const WASTE_TYPE_ICONS: Record<WasteType, React.ReactNode> = {
  plastic: <Layers className="h-4 w-4" />,
  paper: <FileText className="h-4 w-4" />,
  glass: <Wine className="h-4 w-4" />,
  metal: <Cog className="h-4 w-4" />,
  organic: <Apple className="h-4 w-4" />,
  e_waste: <Cpu className="h-4 w-4" />,
  mixed: <Leaf className="h-4 w-4" />,
};

// Custom legend component with icons
function WasteTypeLegend({ data }: { data: WasteTypeData[] }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  
  return (
    <div className="grid grid-cols-2 gap-2 mt-4">
      {data.map((entry) => {
        const percentage = total > 0 ? Math.round((entry.value / total) * 100) : 0;
        return (
          <div
            key={entry.name}
            className="flex items-center gap-2 p-2 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
          >
            <div
              className="p-1.5 rounded-md flex items-center justify-center"
              style={{ backgroundColor: entry.fill, color: 'white' }}
            >
              {WASTE_TYPE_ICONS[entry.type]}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-foreground capitalize truncate">
                {entry.name.replace('-', ' ')}
              </p>
              <p className="text-[10px] text-muted-foreground">
                {entry.value} ({percentage}%)
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function AnalyticsCharts() {
  const { data, isLoading } = useDeliveryAnalytics();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-64 rounded-xl" />
        <div className="grid grid-cols-2 gap-4">
          <Skeleton className="h-20 rounded-xl" />
          <Skeleton className="h-20 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-4">
      {/* Performance Metrics */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20 shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary/20 shadow-inner">
              <TrendingUp className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-medium">Completion Rate</p>
              <p className="text-xl font-bold text-foreground">{data.metrics.completionRate}%</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-chart-2/10 to-chart-2/5 border-chart-2/20 shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-chart-2/20 shadow-inner">
              <Calendar className="h-5 w-5 text-chart-2" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-medium">Avg/Day</p>
              <p className="text-xl font-bold text-foreground">{data.metrics.avgPerDay}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-chart-3/10 to-chart-3/5 border-chart-3/20 shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-chart-3/20 shadow-inner">
              <Target className="h-5 w-5 text-chart-3" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-medium">Total Completed</p>
              <p className="text-xl font-bold text-foreground">{data.metrics.totalCompleted}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-yellow-500/10 to-yellow-500/5 border-yellow-500/20 shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-yellow-500/20 shadow-inner">
              <Star className="h-5 w-5 text-yellow-500" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-medium">Rating</p>
              <div className="flex items-center gap-1">
                <p className="text-xl font-bold text-foreground">{data.metrics.rating.toFixed(1)}</p>
                <span className="text-xs text-muted-foreground">/5</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Weekly Activity Chart */}
      <Card className="bg-card border-border shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
            Weekly Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ChartContainer config={chartConfig} className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.dailyData} barGap={4}>
                <XAxis 
                  dataKey="date" 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11, fontWeight: 500 }}
                />
                <YAxis 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                  width={28}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar 
                  dataKey="completed" 
                  fill="hsl(var(--primary))" 
                  radius={[6, 6, 0, 0]}
                  name="Completed"
                />
                <Bar 
                  dataKey="picked" 
                  fill="hsl(var(--chart-2))" 
                  radius={[6, 6, 0, 0]}
                  name="Picked"
                />
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
          <div className="flex items-center justify-center gap-6 mt-3 pt-3 border-t border-border">
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-sm bg-primary" />
              <span className="text-xs text-muted-foreground">Completed</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-sm bg-chart-2" />
              <span className="text-xs text-muted-foreground">Picked</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Waste Type Breakdown */}
      {data.wasteTypeData.length > 0 && (
        <Card className="bg-card border-border shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Leaf className="h-4 w-4 text-primary" />
              Waste Types Handled
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col lg:flex-row items-center gap-4">
              <ChartContainer config={chartConfig} className="h-44 w-44 flex-shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.wasteTypeData}
                      cx="50%"
                      cy="50%"
                      innerRadius={35}
                      outerRadius={65}
                      paddingAngle={3}
                      dataKey="value"
                      nameKey="name"
                      strokeWidth={2}
                      stroke="hsl(var(--background))"
                    >
                      {data.wasteTypeData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Pie>
                    <ChartTooltip 
                      content={<ChartTooltipContent />} 
                    />
                  </PieChart>
                </ResponsiveContainer>
              </ChartContainer>
              <div className="flex-1 w-full">
                <WasteTypeLegend data={data.wasteTypeData} />
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
