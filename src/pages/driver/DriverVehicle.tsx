import { FormEvent, useState } from 'react';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Input, Select } from '@/src/components/ui/Input';
import { useAuthStore } from '@/src/store/useAuthStore';
import { useToastStore } from '@/src/store/useToastStore';

export function DriverVehicle() {
  const { users, currentUserId, updateVehicle } = useAuthStore();
  const showToast = useToastStore((s) => s.showToast);

  const currentUser = users.find((u) => u.id === currentUserId);
  const [brand, setBrand] = useState(currentUser?.vehicle?.brand || '');
  const [model, setModel] = useState(currentUser?.vehicle?.model || '');
  const [color, setColor] = useState(currentUser?.vehicle?.color || '');
  const [plate, setPlate] = useState(currentUser?.vehicle?.plate || '');
  const [seats, setSeats] = useState(String(currentUser?.vehicle?.seats || 4));
  const [error, setError] = useState('');

  if (!currentUser) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!brand.trim() || !model.trim() || !color.trim() || !plate.trim()) {
      setError('Tous les champs du véhicule sont obligatoires.');
      return;
    }
    updateVehicle({
      brand: brand.trim(),
      model: model.trim(),
      color: color.trim(),
      plate: plate.trim().toUpperCase(),
      seats: Number(seats),
    });
    showToast('Informations du véhicule enregistrées.');
  };

  return (
    <Card padding="lg" className="max-w-xl">
      <h2 className="text-lg font-bold text-slate-900 mb-4">Mon véhicule</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Input
            label="Marque"
            placeholder="Ex. Hyundai"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
          />
          <Input
            label="Modèle"
            placeholder="Ex. Tucson"
            value={model}
            onChange={(e) => setModel(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <Input
            label="Couleur"
            placeholder="Ex. Gris argent"
            value={color}
            onChange={(e) => setColor(e.target.value)}
          />
          <Input
            label="Immatriculation"
            placeholder="DK-1234-AB"
            value={plate}
            onChange={(e) => setPlate(e.target.value)}
            hint="Format DK-1234-AB ou TH-5678-CD"
          />
          <Select
            label="Places passagers"
            value={seats}
            onChange={(e) => setSeats(e.target.value)}
          >
            <option value="2">2 places</option>
            <option value="3">3 places</option>
            <option value="4">4 places</option>
          </Select>
        </div>

        {error && <p className="text-xs font-medium text-red-600">{error}</p>}

        <Button type="submit" variant="primary" size="md">
          Enregistrer le véhicule
        </Button>
      </form>
    </Card>
  );
}
