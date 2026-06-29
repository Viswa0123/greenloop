import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { AnalyticsDaily } from '@/types/database';
import { Card, CardContent } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { TrendingUp, Leaf, Recycle, BarChart3 } from 'lucide-react';

const COLORS = ['#00BFA6', '#00A896', '#008B7A', '#006D5E', '#005042'];

export default function Analytics() {
  const [analytics, setAnalytics] = useState<AnalyticsDaily[]>([]);
  const [wasteDistribution, setWasteDistribution] = useState<any[]>([]);
  const [totals, setTotals] = useState({ co2: 0, landfill: 0, pickups: 0, weight: 0 });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    const { data: analyticsData } = await supabase.from('analytics_daily').select('*').order('date', { ascending: true }).limit(30);
    const { data: pickupsData } = await supabase.from('pickups').select('waste_type');
    
    if (analyticsData) {
      setAnalytics(analyticsData as AnalyticsDaily[]);
      const co2 = analyticsData.reduce((sum, d) => sum + Number(d.co2_saved), 0);
      const landfill = analyticsData.reduce((sum, d) => sum + Number(d.landfill_reduction), 0);
      const pickups = analyticsData.reduce((sum, d) => sum + d.total_pickups, 0);
      const weight = analyticsData.reduce((sum, d) => sum + Number(d.total_weight), 0);
      setTotals({ co2, landfill, pickups, weight });
    }
    
    if (pickupsData) {
      const counts: Record<string, number> = {};
      pickupsData.forEach((p: any) => { counts[p.waste_type] = (counts[p.waste_type] || 0) + 1; });
      setWasteDistribution(Object.entries(counts).map(([name, value]) => ({ name: name.replace('_', ' '), value })));
    }
    setIsLoading(false);
  };

  const chartData = analytics.slice(-14).map(d => ({
    date: new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    pickups: d.total_pickups,
    weight: Number(d.total_weight),
  }));

  const statCards = [
    { title: 'Total Pickups', value: totals.pickups, icon: BarChart3, suffix: '' },
    { title: 'Waste Collected', value: totals.weight.toFixed(0), icon: Recycle, suffix: ' kg' },
    { title: 'CO₂ Saved', value: totals.co2.toFixed(0), icon: Leaf, suffix: ' kg' },
    { title: 'Landfill Reduction', value: totals.landfill.toFixed(0), icon: TrendingUp, suffix: ' kg' },
  ];

  if (isLoading) return <div className="space-y-6">{[...Array(4)].map((_, i) => <div key={i} className="h-32 bg-muted rounded-xl animate-pulse" />)}</div>;

  return (
    <div className="space-y-4 sm:space-y-6 w-full max-w-full overflow-x-hidden animate-fade-in">
      <div><h1 className="text-xl sm:text-2xl font-bold">Analytics Dashboard</h1><p className="text-sm text-muted-foreground">Environmental impact & insights</p></div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat) => (
          <Card key={stat.title} className="border-0 shadow-card">
            <CardContent className="p-4">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-3"><stat.icon className="w-5 h-5 text-primary" /></div>
              <p className="text-2xl font-bold">{stat.value}{stat.suffix}</p>
              <p className="text-xs text-muted-foreground">{stat.title}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="border-0 shadow-card">
          <CardContent className="p-6">
            <h3 className="font-semibold mb-4">Daily Pickup Trends</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={chartData}><XAxis dataKey="date" tick={{ fontSize: 12 }} /><YAxis tick={{ fontSize: 12 }} /><Tooltip /><Bar dataKey="pickups" fill="hsl(168, 76%, 42%)" radius={[4, 4, 0, 0]} /></BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-card">
          <CardContent className="p-6">
            <h3 className="font-semibold mb-4">Waste Type Distribution</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart><Pie data={wasteDistribution} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name }) => name}>{wasteDistribution.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip /></PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card className="border-0 shadow-card">
        <CardContent className="p-6">
          <h3 className="font-semibold mb-4">Weight Collected Over Time</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={chartData}><XAxis dataKey="date" tick={{ fontSize: 12 }} /><YAxis tick={{ fontSize: 12 }} /><Tooltip /><Line type="monotone" dataKey="weight" stroke="hsl(168, 76%, 42%)" strokeWidth={2} dot={{ fill: 'hsl(168, 76%, 42%)' }} /></LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
