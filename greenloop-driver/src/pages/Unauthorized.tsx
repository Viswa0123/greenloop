import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ShieldX } from 'lucide-react';

export default function Unauthorized() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="text-center">
        <ShieldX className="h-16 w-16 text-destructive mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-foreground mb-2">Unauthorized</h1>
        <p className="text-muted-foreground mb-6">You don't have permission to access this page.</p>
        <Button asChild>
          <Link to="/auth">Go to Login</Link>
        </Button>
      </div>
    </div>
  );
}
