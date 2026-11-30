import { FormEvent, useMemo, useState } from 'react';
import { Send } from 'lucide-react';
import { Avatar } from '@/src/components/ui/Avatar';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { MEETING_POINTS } from '@/src/data/seed';
import { formatDateTimeShort, formatTimeFr } from '@/src/lib/format';
import { useAuthStore } from '@/src/store/useAuthStore';
import { useBookingsStore } from '@/src/store/useBookingsStore';
import { useTripsStore } from '@/src/store/useTripsStore';

interface MessagesThreadViewProps {
  role: 'passenger' | 'driver';
}

export function MessagesThreadView({ role }: MessagesThreadViewProps) {
  const { users, currentUserId } = useAuthStore();
  const { bookings, messages, sendMessage } = useBookingsStore();
  const trips = useTripsStore((s) => s.trips);

  const threads = useMemo(() => {
    return bookings
      .filter((b) => {
        if (b.status === 'cancelled') return false;
        const trp = trips.find((t) => t.id === b.tripId);
        if (!trp) return false;
        return role === 'passenger'
          ? b.passengerId === currentUserId
          : trp.driverId === currentUserId;
      })
      .map((b) => {
        const trp = trips.find((t) => t.id === b.tripId)!;
        const otherId = role === 'passenger' ? trp.driverId : b.passengerId;
        const otherUser = users.find((u) => u.id === otherId);
        const threadMsgs = messages.filter((m) => m.bookingId === b.id);
        const fromPt = MEETING_POINTS.find((p) => p.id === trp.fromPointId);
        const toPt = MEETING_POINTS.find((p) => p.id === trp.toPointId);
        return { booking: b, trip: trp, otherUser, threadMsgs, fromPt, toPt };
      })
      .filter((t) => t.otherUser);
  }, [bookings, trips, role, currentUserId, users, messages]);

  const [selectedBookingId, setSelectedBookingId] = useState<string>(
    threads[0]?.booking.id || ''
  );
  const [draft, setDraft] = useState<string>('');

  const activeThread =
    threads.find((t) => t.booking.id === selectedBookingId) || threads[0];

  if (!activeThread || !currentUserId) {
    return (
      <EmptyState
        title="Aucune conversation"
        description="Les échanges avec vos conducteurs ou passagers apparaissent ici dès qu’une réservation est créée."
      />
    );
  }

  const handleSend = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || !activeThread.otherUser) return;
    sendMessage({
      bookingId: activeThread.booking.id,
      tripId: activeThread.trip.id,
      senderId: currentUserId,
      receiverId: activeThread.otherUser.id,
      text: draft.trim(),
    });
    setDraft('');
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
      {/* Liste des conversations */}
      <Card padding="none" className="md:col-span-4 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100">
          <h2 className="text-sm font-bold text-slate-900">Conversations</h2>
        </div>
        <div className="divide-y divide-slate-100">
          {threads.map((th) => {
            const active = th.booking.id === activeThread.booking.id;
            const lastMsg = th.threadMsgs[th.threadMsgs.length - 1];
            return (
              <button
                key={th.booking.id}
                type="button"
                onClick={() => setSelectedBookingId(th.booking.id)}
                className={`w-full p-3.5 text-left flex items-start gap-3 transition-colors cursor-pointer ${
                  active ? 'bg-primary-light' : 'hover:bg-slate-50'
                }`}
              >
                <Avatar
                  firstName={th.otherUser!.firstName}
                  lastName={th.otherUser!.lastName}
                  imageDataUrl={th.otherUser!.avatarDataUrl}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 truncate">
                      {th.otherUser!.firstName} {th.otherUser!.lastName}
                    </span>
                    <span className="text-[11px] text-slate-500 tabular-nums shrink-0">
                      {th.booking.code}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 truncate">
                    {th.fromPt?.shortName} → {th.toPt?.shortName} ·{' '}
                    {formatTimeFr(th.trip.departureTime)}
                  </p>
                  {lastMsg && (
                    <p className="text-xs text-slate-500 truncate mt-1">
                      {lastMsg.text}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Fil actif */}
      <Card padding="none" className="md:col-span-8 flex flex-col min-h-[380px] max-h-[540px]">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Avatar
              firstName={activeThread.otherUser!.firstName}
              lastName={activeThread.otherUser!.lastName}
              imageDataUrl={activeThread.otherUser!.avatarDataUrl}
              size="sm"
            />
            <div>
              <p className="text-sm font-bold text-slate-900">
                {activeThread.otherUser!.firstName} {activeThread.otherUser!.lastName}
              </p>
              <p className="text-xs text-slate-500">
                {activeThread.fromPt?.shortName} → {activeThread.toPt?.shortName} ·{' '}
                {activeThread.booking.code}
              </p>
            </div>
          </div>
          <span className="text-xs font-medium text-slate-600 tabular-nums">
            {activeThread.otherUser!.phone}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FAFAFA]">
          {activeThread.threadMsgs.length === 0 ? (
            <p className="text-xs text-slate-500">
              Aucun message pour l’instant. Écrivez pour confirmer votre point de rencontre.
            </p>
          ) : (
            activeThread.threadMsgs.map((m) => {
              const isMine = m.senderId === currentUserId;
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm ${
                      isMine
                        ? 'bg-primary text-white'
                        : 'bg-white border border-slate-200 text-slate-900'
                    }`}
                  >
                    {m.text}
                  </div>
                  <span className="text-[11px] text-slate-400 mt-1 px-1">
                    {formatDateTimeShort(m.createdAt)}
                  </span>
                </div>
              );
            })
          )}
        </div>

        <form
          onSubmit={handleSend}
          className="p-3 border-t border-slate-200 bg-white flex items-center gap-2"
        >
          <input
            type="text"
            placeholder="Écrire un message..."
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:border-primary"
          />
          <Button type="submit" variant="primary" size="md" aria-label="Envoyer">
            <Send size={16} strokeWidth={1.75} />
            <span className="hidden sm:inline">Envoyer</span>
          </Button>
        </form>
      </Card>
    </div>
  );
}
