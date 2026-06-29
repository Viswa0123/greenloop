import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { RecyclingCompany, WasteType } from '@/types/database';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Building2, Plus, MapPin, Mail, Phone, Trash2, Edit } from 'lucide-react';

const wasteTypes: WasteType[] = ['plastic', 'paper', 'metal', 'glass', 'organic', 'e_waste', 'textile', 'mixed'];

export default function RecyclingCompanies() {
  const [companies, setCompanies] = useState<RecyclingCompany[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', location: '', capacity: '', contact_email: '', contact_phone: '', waste_types: [] as WasteType[] });
  const { toast } = useToast();

  useEffect(() => { fetchCompanies(); }, []);

  const fetchCompanies = async () => {
    const { data } = await supabase.from('recycling_companies').select('*').order('name');
    setCompanies((data as RecyclingCompany[]) || []);
    setIsLoading(false);
  };

  const handleSubmit = async () => {
    if (!formData.name || !formData.location || !formData.capacity) {
      toast({ title: 'Error', description: 'Please fill required fields', variant: 'destructive' });
      return;
    }
    const { error } = await supabase.from('recycling_companies').insert({
      name: formData.name, location: formData.location, capacity: parseInt(formData.capacity),
      contact_email: formData.contact_email || null, contact_phone: formData.contact_phone || null,
      waste_types: formData.waste_types.length > 0 ? formData.waste_types : ['mixed'],
    });
    if (error) toast({ title: 'Error', description: 'Failed to add company', variant: 'destructive' });
    else { toast({ title: 'Success', description: 'Company added' }); setDialogOpen(false); fetchCompanies(); setFormData({ name: '', location: '', capacity: '', contact_email: '', contact_phone: '', waste_types: [] }); }
  };

  const deleteCompany = async (id: string) => {
    const { error } = await supabase.from('recycling_companies').delete().eq('id', id);
    if (!error) { toast({ title: 'Deleted', description: 'Company removed' }); fetchCompanies(); }
  };

  const toggleWasteType = (type: WasteType) => {
    setFormData(prev => ({ ...prev, waste_types: prev.waste_types.includes(type) ? prev.waste_types.filter(t => t !== type) : [...prev.waste_types, type] }));
  };

  return (
    <div className="space-y-4 sm:space-y-6 w-full max-w-full overflow-x-hidden animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold">Recycling Companies</h1>
          <p className="text-sm text-muted-foreground">Manage recycling partners</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="w-full sm:w-auto">
              <Plus className="w-4 h-4 mr-2" />Add Company
            </Button>
          </DialogTrigger>
          <DialogContent className="mx-4 sm:mx-auto max-w-lg">
            <DialogHeader><DialogTitle>Add Recycling Company</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div><Label>Name *</Label><Input value={formData.name} onChange={(e) => setFormData(p => ({ ...p, name: e.target.value }))} /></div>
              <div><Label>Location *</Label><Input value={formData.location} onChange={(e) => setFormData(p => ({ ...p, location: e.target.value }))} /></div>
              <div><Label>Capacity (kg) *</Label><Input type="number" value={formData.capacity} onChange={(e) => setFormData(p => ({ ...p, capacity: e.target.value }))} /></div>
              <div><Label>Email</Label><Input value={formData.contact_email} onChange={(e) => setFormData(p => ({ ...p, contact_email: e.target.value }))} /></div>
              <div><Label>Phone</Label><Input value={formData.contact_phone} onChange={(e) => setFormData(p => ({ ...p, contact_phone: e.target.value }))} /></div>
              <div>
                <Label>Waste Types</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {wasteTypes.map(t => (
                    <button 
                      key={t} 
                      type="button" 
                      onClick={() => toggleWasteType(t)} 
                      className={`px-3 py-1.5 rounded-full text-xs capitalize transition-all ${formData.waste_types.includes(t) ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
                    >
                      {t.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>
              <Button onClick={handleSubmit} className="w-full">Add Company</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {isLoading ? (
          [...Array(4)].map((_, i) => <div key={i} className="h-40 bg-muted rounded-xl animate-pulse" />)
        ) : companies.length === 0 ? (
          <Card className="border-0 shadow-card sm:col-span-2">
            <CardContent className="py-12 text-center text-muted-foreground">
              <Building2 className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>No companies yet</p>
            </CardContent>
          </Card>
        ) : (
          companies.map((company) => (
            <Card key={company.id} className="border-0 shadow-card">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Building2 className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-sm sm:text-base truncate">{company.name}</h3>
                      <p className="text-xs sm:text-sm text-muted-foreground flex items-center gap-1">
                        <MapPin className="w-3 h-3 flex-shrink-0" />
                        <span className="truncate">{company.location}</span>
                      </p>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {company.waste_types.slice(0, 3).map(t => (
                          <span key={t} className="text-xs px-2 py-0.5 bg-primary/10 text-primary rounded-full capitalize">
                            {t.replace('_', ' ')}
                          </span>
                        ))}
                        {company.waste_types.length > 3 && (
                          <span className="text-xs px-2 py-0.5 bg-muted text-muted-foreground rounded-full">
                            +{company.waste_types.length - 3}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-2">
                        Capacity: {company.current_load || 0}/{company.capacity} kg
                      </p>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="text-destructive flex-shrink-0 -mr-2" onClick={() => deleteCompany(company.id)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
