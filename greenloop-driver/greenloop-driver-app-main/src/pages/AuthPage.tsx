import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import greenLoopLogo from '@/assets/green-loop-logo.jpg';

export default function AuthPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const { error } = await signIn(email, password);
    
    if (error) {
      toast({
        title: 'Login Failed',
        description: error.message,
        variant: 'destructive',
      });
    } else {
      navigate('/delivery');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <div className="gradient-header text-primary-foreground px-6 pt-12 pb-24">
        <h1 className="text-3xl font-bold">Hello,</h1>
        <p className="text-2xl font-semibold opacity-90">Welcome back !</p>
      </div>

      <div className="flex-1 bg-card rounded-t-3xl -mt-8 px-6 pt-8 pb-6 relative">
        <div className="w-12 h-1.5 bg-muted rounded-full mx-auto mb-8" />
        
        <div className="flex justify-center mb-6">
          <img src={greenLoopLogo} alt="Green Loop" className="h-20 w-20 rounded-full" />
        </div>

        <h2 className="text-xl font-semibold text-center text-foreground mb-8">
          Enter to your account
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="delivery@greenloop.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="mt-1"
            />
          </div>

          <Button type="submit" className="w-full mt-6" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Login'}
          </Button>
        </form>
      </div>
    </div>
  );
}
