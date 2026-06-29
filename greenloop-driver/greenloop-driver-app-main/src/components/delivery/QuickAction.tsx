import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

interface QuickActionProps {
  icon: LucideIcon;
  label: string;
  to: string;
  badge?: number;
  variant?: 'default' | 'primary';
}

export function QuickAction({ 
  icon: Icon, 
  label, 
  to, 
  badge,
  variant = 'default'
}: QuickActionProps) {
  return (
    <Link
      to={to}
      className={cn(
        "flex flex-col items-center justify-center p-6 rounded-xl border transition-all card-hover relative",
        variant === 'primary' 
          ? "bg-primary/10 border-primary/20 hover:bg-primary/15" 
          : "bg-card border-border hover:bg-secondary/50"
      )}
    >
      {badge !== undefined && badge > 0 && (
        <span className="absolute top-2 right-2 min-w-[20px] h-5 flex items-center justify-center px-1.5 bg-primary text-primary-foreground text-xs font-bold rounded-full">
          {badge}
        </span>
      )}
      <div className={cn(
        "rounded-xl p-3 mb-3",
        variant === 'primary' 
          ? "bg-primary text-primary-foreground" 
          : "bg-secondary text-foreground"
      )}>
        <Icon className="h-6 w-6" />
      </div>
      <span className="text-sm font-medium text-foreground text-center">{label}</span>
    </Link>
  );
}
