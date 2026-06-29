import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import greenLoopLogo from '@/assets/green-loop-logo.jpg';

const Index = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-[100dvh] w-screen gradient-primary flex flex-col items-center justify-center p-4 overflow-hidden">
      <div className="text-center space-y-4 animate-fade-in w-full max-w-[280px] sm:max-w-md">
        <img 
          src={greenLoopLogo} 
          alt="Green Loop Logo" 
          className="w-20 h-20 sm:w-32 sm:h-32 rounded-xl sm:rounded-2xl object-cover shadow-2xl mx-auto mb-2 sm:mb-4"
        />
        <h1 className="text-2xl sm:text-4xl font-bold text-primary-foreground">Green Loop</h1>
        <p className="text-primary-foreground/80 text-sm sm:text-lg max-w-md mx-auto">
          Sustainable waste management for a greener tomorrow
        </p>
        <Button 
          onClick={() => navigate('/auth')} 
          variant="secondary"
          size="default"
          className="mt-4 sm:mt-8 font-semibold w-full sm:w-auto"
        >
          Admin Login
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </div>
    </div>
  );
};

export default Index;
