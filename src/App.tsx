import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '@/src/components/layout/AppLayout';
import { AdminPage } from '@/src/pages/admin/AdminPage';
import { DriverBookings } from '@/src/pages/driver/DriverBookings';
import { DriverDashboard } from '@/src/pages/driver/DriverDashboard';
import { DriverDocuments } from '@/src/pages/driver/DriverDocuments';
import { DriverEarnings } from '@/src/pages/driver/DriverEarnings';
import { DriverLayout } from '@/src/pages/driver/DriverLayout';
import { DriverMessages } from '@/src/pages/driver/DriverMessages';
import { DriverParcels } from '@/src/pages/driver/DriverParcels';
import { DriverRequests } from '@/src/pages/driver/DriverRequests';
import { DriverReviews } from '@/src/pages/driver/DriverReviews';
import { DriverTrips } from '@/src/pages/driver/DriverTrips';
import { DriverVehicle } from '@/src/pages/driver/DriverVehicle';
import { PublishTripPage } from '@/src/pages/driver/PublishTripPage';
import { PassengerBookings } from '@/src/pages/passenger/PassengerBookings';
import { PassengerDashboard } from '@/src/pages/passenger/PassengerDashboard';
import { PassengerLayout } from '@/src/pages/passenger/PassengerLayout';
import { PassengerMessages } from '@/src/pages/passenger/PassengerMessages';
import { PassengerParcels } from '@/src/pages/passenger/PassengerParcels';
import { PassengerPayments } from '@/src/pages/passenger/PassengerPayments';
import { PassengerProfile } from '@/src/pages/passenger/PassengerProfile';
import { PassengerRequests } from '@/src/pages/passenger/PassengerRequests';
import { PassengerReviews } from '@/src/pages/passenger/PassengerReviews';
import { HomePage } from '@/src/pages/public/HomePage';
import { LoginPage } from '@/src/pages/public/LoginPage';
import { NewRequestPage } from '@/src/pages/public/NewRequestPage';
import { PaymentPage } from '@/src/pages/public/PaymentPage';
import { SearchResultsPage } from '@/src/pages/public/SearchResultsPage';
import { TripDetailPage } from '@/src/pages/public/TripDetailPage';

export default function App() {
  return (
    <BrowserRouter>
      <AppLayout>
        <Routes>
          {/* Pages publiques */}
          <Route path="/" element={<HomePage />} />
          <Route path="/recherche" element={<SearchResultsPage />} />
          <Route path="/trajet/:id" element={<TripDetailPage />} />
          <Route path="/paiement/:bookingId" element={<PaymentPage />} />
          <Route path="/connexion" element={<LoginPage />} />
          <Route path="/demande/nouvelle" element={<NewRequestPage />} />

          {/* Espace passager */}
          <Route
            path="/passager"
            element={
              <PassengerLayout>
                <PassengerDashboard />
              </PassengerLayout>
            }
          />
          <Route
            path="/passager/reservations"
            element={
              <PassengerLayout>
                <PassengerBookings />
              </PassengerLayout>
            }
          />
          <Route
            path="/passager/colis"
            element={
              <PassengerLayout>
                <PassengerParcels />
              </PassengerLayout>
            }
          />
          <Route
            path="/passager/demandes"
            element={
              <PassengerLayout>
                <PassengerRequests />
              </PassengerLayout>
            }
          />
          <Route
            path="/passager/paiements"
            element={
              <PassengerLayout>
                <PassengerPayments />
              </PassengerLayout>
            }
          />
          <Route
            path="/passager/messages"
            element={
              <PassengerLayout>
                <PassengerMessages />
              </PassengerLayout>
            }
          />
          <Route
            path="/passager/avis"
            element={
              <PassengerLayout>
                <PassengerReviews />
              </PassengerLayout>
            }
          />
          <Route
            path="/passager/profil"
            element={
              <PassengerLayout>
                <PassengerProfile />
              </PassengerLayout>
            }
          />

          {/* Espace conducteur */}
          <Route
            path="/conducteur"
            element={
              <DriverLayout>
                <DriverDashboard />
              </DriverLayout>
            }
          />
          <Route
            path="/conducteur/publier"
            element={
              <DriverLayout>
                <PublishTripPage />
              </DriverLayout>
            }
          />
          <Route
            path="/conducteur/trajets"
            element={
              <DriverLayout>
                <DriverTrips />
              </DriverLayout>
            }
          />
          <Route
            path="/conducteur/reservations"
            element={
              <DriverLayout>
                <DriverBookings />
              </DriverLayout>
            }
          />
          <Route
            path="/conducteur/colis"
            element={
              <DriverLayout>
                <DriverParcels />
              </DriverLayout>
            }
          />
          <Route
            path="/conducteur/demandes"
            element={
              <DriverLayout>
                <DriverRequests />
              </DriverLayout>
            }
          />
          <Route
            path="/conducteur/revenus"
            element={
              <DriverLayout>
                <DriverEarnings />
              </DriverLayout>
            }
          />
          <Route
            path="/conducteur/vehicule"
            element={
              <DriverLayout>
                <DriverVehicle />
              </DriverLayout>
            }
          />
          <Route
            path="/conducteur/documents"
            element={
              <DriverLayout>
                <DriverDocuments />
              </DriverLayout>
            }
          />
          <Route
            path="/conducteur/avis"
            element={
              <DriverLayout>
                <DriverReviews />
              </DriverLayout>
            }
          />
          <Route
            path="/conducteur/messages"
            element={
              <DriverLayout>
                <DriverMessages />
              </DriverLayout>
            }
          />

          {/* Espace administrateur */}
          <Route path="/admin" element={<AdminPage />} />

          {/* Repli */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppLayout>
    </BrowserRouter>
  );
}
