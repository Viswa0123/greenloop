import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Users, Award, Package, Eye, Loader2, Search, ChevronRight } from 'lucide-react';
import { format } from 'date-fns';

interface UserWithStats {
  id: string;
  user_id: string;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  rewards_points: number;
  created_at: string;
  total_pickups: number;
  completed_pickups: number;
  pending_pickups: number;
}

interface Pickup {
  id: string;
  waste_type: string;
  estimated_weight: number;
  status: string;
  scheduled_date: string | null;
  created_at: string;
  address: string;
}

export default function UserActivity() {
  const [selectedUser, setSelectedUser] = useState<UserWithStats | null>(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const { data: users, isLoading } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => {
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (profilesError) throw profilesError;

      const { data: pickups, error: pickupsError } = await supabase
        .from('pickups')
        .select('user_id, status');

      if (pickupsError) throw pickupsError;

      const usersWithStats: UserWithStats[] = (profiles || []).map(profile => {
        const userPickups = pickups?.filter(p => p.user_id === profile.user_id) || [];
        return {
          ...profile,
          total_pickups: userPickups.length,
          completed_pickups: userPickups.filter(p => p.status === 'delivered').length,
          pending_pickups: userPickups.filter(p => p.status === 'pending').length,
        };
      });

      return usersWithStats;
    },
  });

  const { data: userPickups, isLoading: pickupsLoading } = useQuery({
    queryKey: ['user-pickups', selectedUser?.user_id],
    queryFn: async () => {
      if (!selectedUser) return [];
      const { data, error } = await supabase
        .from('pickups')
        .select('*')
        .eq('user_id', selectedUser.user_id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as Pickup[];
    },
    enabled: !!selectedUser,
  });

  const filteredUsers = useMemo(() => {
    if (!users) return [];
    
    return users.filter(user => {
      const matchesSearch = !searchQuery || 
        (user.full_name?.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (user.phone?.toLowerCase().includes(searchQuery.toLowerCase()));
      
      let matchesStatus = true;
      if (statusFilter === 'has_pending') {
        matchesStatus = user.pending_pickups > 0;
      } else if (statusFilter === 'has_completed') {
        matchesStatus = user.completed_pickups > 0;
      } else if (statusFilter === 'no_pickups') {
        matchesStatus = user.total_pickups === 0;
      } else if (statusFilter === 'active') {
        matchesStatus = user.total_pickups > 0;
      }
      
      return matchesSearch && matchesStatus;
    });
  }, [users, searchQuery, statusFilter]);

  const totalUsers = users?.length || 0;
  const totalRewards = users?.reduce((sum, u) => sum + (u.rewards_points || 0), 0) || 0;
  const totalPickups = users?.reduce((sum, u) => sum + u.total_pickups, 0) || 0;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'delivered': return 'bg-success/10 text-success';
      case 'picked': return 'bg-info/10 text-info';
      case 'assigned': return 'bg-warning/10 text-warning';
      case 'pending': return 'bg-warning/10 text-warning';
      case 'cancelled': return 'bg-destructive/10 text-destructive';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const getInitials = (name: string | null) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const handleViewHistory = (user: UserWithStats) => {
    setSelectedUser(user);
    setIsHistoryOpen(true);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 w-full max-w-full overflow-x-hidden animate-fade-in">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold">User Activity</h1>
        <p className="text-sm text-muted-foreground">Monitor user engagement and pickup history</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <Card className="border-0 shadow-card">
          <CardContent className="p-3 sm:pt-6 sm:p-6">
            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4">
              <div className="p-2 sm:p-3 rounded-xl bg-primary/10">
                <Users className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
              </div>
              <div className="text-center sm:text-left">
                <p className="text-lg sm:text-2xl font-bold">{totalUsers}</p>
                <p className="text-xs text-muted-foreground">Users</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-card">
          <CardContent className="p-3 sm:pt-6 sm:p-6">
            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4">
              <div className="p-2 sm:p-3 rounded-xl bg-warning/10">
                <Award className="w-5 h-5 sm:w-6 sm:h-6 text-warning" />
              </div>
              <div className="text-center sm:text-left">
                <p className="text-lg sm:text-2xl font-bold">{totalRewards.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">Rewards</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-card">
          <CardContent className="p-3 sm:pt-6 sm:p-6">
            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4">
              <div className="p-2 sm:p-3 rounded-xl bg-success/10">
                <Package className="w-5 h-5 sm:w-6 sm:h-6 text-success" />
              </div>
              <div className="text-center sm:text-left">
                <p className="text-lg sm:text-2xl font-bold">{totalPickups}</p>
                <p className="text-xs text-muted-foreground">Pickups</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <Card className="border-0 shadow-card">
        <CardContent className="p-4 sm:pt-6">
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by name or phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Users</SelectItem>
                <SelectItem value="active">Has Pickups</SelectItem>
                <SelectItem value="no_pickups">No Pickups</SelectItem>
                <SelectItem value="has_pending">Has Pending</SelectItem>
                <SelectItem value="has_completed">Has Completed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Users List - Mobile Cards / Desktop would need table component */}
      <Card className="border-0 shadow-card">
        <CardHeader className="flex flex-row items-center justify-between pb-2 sm:pb-4">
          <CardTitle className="text-base sm:text-lg">All Users</CardTitle>
          <span className="text-xs sm:text-sm text-muted-foreground">
            {filteredUsers.length} of {users?.length || 0}
          </span>
        </CardHeader>
        <CardContent className="p-0 sm:p-6 sm:pt-0">
          {filteredUsers.length > 0 ? (
            <div className="divide-y divide-border">
              {filteredUsers.map((user) => (
                <div 
                  key={user.id} 
                  className="p-4 hover:bg-muted/50 transition-colors"
                  onClick={() => handleViewHistory(user)}
                >
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10 sm:h-11 sm:w-11">
                      <AvatarImage src={user.avatar_url || undefined} />
                      <AvatarFallback className="bg-primary/10 text-primary text-sm">
                        {getInitials(user.full_name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-medium text-sm sm:text-base truncate">
                          {user.full_name || 'Unknown'}
                        </p>
                        <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                      </div>
                      <p className="text-xs text-muted-foreground truncate">
                        {user.phone || 'No phone'}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        <Badge variant="secondary" className="bg-warning/10 text-warning text-xs">
                          {user.rewards_points} pts
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {user.total_pickups} pickups
                        </span>
                        {user.pending_pickups > 0 && (
                          <Badge className="bg-warning/10 text-warning text-xs">
                            {user.pending_pickups} pending
                          </Badge>
                        )}
                        {user.completed_pickups > 0 && (
                          <Badge className="bg-success/10 text-success text-xs">
                            {user.completed_pickups} done
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <Users className="w-12 h-12 mx-auto mb-4 opacity-30" />
              <p>{searchQuery || statusFilter !== 'all' ? 'No users match your filters' : 'No users found'}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pickup History Dialog */}
      <Dialog open={isHistoryOpen} onOpenChange={setIsHistoryOpen}>
        <DialogContent className="max-w-lg sm:max-w-2xl max-h-[85vh] overflow-y-auto mx-4 sm:mx-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <Avatar className="h-10 w-10">
                <AvatarImage src={selectedUser?.avatar_url || undefined} />
                <AvatarFallback className="bg-primary/10 text-primary">
                  {getInitials(selectedUser?.full_name || null)}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-base sm:text-lg">{selectedUser?.full_name || 'Unknown User'}</p>
                <p className="text-sm text-muted-foreground font-normal">
                  {selectedUser?.rewards_points} reward points
                </p>
              </div>
            </DialogTitle>
          </DialogHeader>

          <div className="mt-4">
            <h4 className="font-semibold mb-3">Pickup History</h4>
            {pickupsLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : userPickups && userPickups.length > 0 ? (
              <div className="space-y-3">
                {userPickups.map((pickup) => (
                  <div
                    key={pickup.id}
                    className="p-3 sm:p-4 rounded-lg border bg-card"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="outline" className="capitalize text-xs">
                            {pickup.waste_type.replace('_', ' ')}
                          </Badge>
                          <Badge className={`${getStatusColor(pickup.status)} text-xs`}>
                            {pickup.status}
                          </Badge>
                        </div>
                        <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2">
                          {pickup.address}
                        </p>
                        <p className="text-xs sm:text-sm">
                          Weight: {pickup.estimated_weight} kg
                        </p>
                      </div>
                      <div className="text-left sm:text-right text-xs text-muted-foreground">
                        <p>{format(new Date(pickup.created_at), 'MMM d, yyyy')}</p>
                        {pickup.scheduled_date && (
                          <p>Scheduled: {format(new Date(pickup.scheduled_date), 'MMM d')}</p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center py-8 text-muted-foreground">
                No pickup history found
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}