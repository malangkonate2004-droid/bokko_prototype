import { FormEvent, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Input, Select, Textarea } from '@/src/components/ui/Input';
import { MEETING_POINTS } from '@/src/data/seed';
import { getOffsetDateISO } from '@/src/lib/format';
import { useAuthStore } from '@/src/store/useAuthStore';
import { useToastStore } from '@/src/store/useToastStore';
import { useTripsStore } from '@/src/store/useTripsStore';

export function NewRequestPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const currentUserId = useAuthStore((s) => s.currentUserId);
  const addRequest = useTripsStore((s) => s.addRequest);
  const showToast = useToastStore((s) => s.showToast);

  const initialFromCity = searchParams.get('from');
  const initialToCity = searchParams.get('to');

  const defaultFrom =
    MEETING_POINTS.find((p) => p.city === initialFromCity)?.id || 'mp-dk-vdn';
  const defaultTo =
    MEETING_POINTS.find((p) => p.city === initialToCity)?.id || 'mp-th-promenade';

  const todayISO = getOffsetDateISO(0);
  const [fromPointId, setFromPointId] = useState<string>(defaultFrom);
  const [toPointId, setToPointId] = useState<string>(defaultTo);
  const [date, setDate] = useState<string>(searchParams.get('date') || todayISO);
  const [timeSlot, setTimeSlot] = useState<'matin' | 'apres_midi' | 'soir'>('matin');
  const [seatsNeeded, setSeatsNeeded] = useState<number>(1);
  const [note, setNote] = useState<string>('');
  const [error, setError] = useState<string>('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!currentUserId) {
      showToast('Connectez-vous pour publier une demande.', 'info');
      navigate('/connexion?redirect=/demande/nouvelle');
      return;
    }
    if (fromPointId === toPointId) {
      setError('Le point de départ et la destination doivent être différents.');
      return;
    }

    addRequest({
      passengerId: currentUserId,
      fromPointId,
      toPointId,
      date,
      timeSlot,
      seatsNeeded,
      note: note.trim() || undefined,
    });
    showToast('Demande publiée. Les conducteurs de cet axe peuvent vous répondre.');
    navigate('/passager/demandes');
  };

  return (
    <div className="max-w-xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
          Publier une demande de trajet
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Indiquez votre itinéraire et votre créneau horaire : un conducteur qui fait la route pourra vous proposer sa voiture.
        </p>
      </div>

      <Card padding="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Select
            label="Point de départ souhaité"
            value={fromPointId}
            onChange={(e) => setFromPointId(e.target.value)}
          >
            {MEETING_POINTS.map((pt) => (
              <option key={pt.id} value={pt.id}>
                {pt.name}
              </option>
            ))}
          </Select>

          <Select
            label="Destination"
            value={toPointId}
            onChange={(e) => setToPointId(e.target.value)}
          >
            {MEETING_POINTS.map((pt) => (
              <option key={pt.id} value={pt.id}>
                {pt.name}
              </option>
            ))}
          </Select>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Date"
              type="date"
              min={todayISO}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />

            <Select
              label="Plage horaire"
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value as typeof timeSlot)}
            >
              <option value="matin">Matin (06 h – 12 h)</option>
              <option value="apres_midi">Après-midi (12 h – 18 h)</option>
              <option value="soir">Soir (18 h – 22 h)</option>
            </Select>

            <Select
              label="Places"
              value={String(seatsNeeded)}
              onChange={(e) => setSeatsNeeded(Number(e.target.value))}
            >
              <option value="1">1 place</option>
              <option value="2">2 places</option>
              <option value="3">3 places</option>
            </Select>
          </div>

          <Textarea
            label="Précision facultative (bagage, horaire précis...)"
            placeholder="Ex. J’ai une valise cabine et je souhaite arriver avant 10 h."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />

          {error && <p className="text-xs font-medium text-red-600">{error}</p>}

          <Button type="submit" variant="primary" size="lg" fullWidth>
            Publier ma demande
          </Button>
        </form>
      </Card>
    </div>
  );
}
