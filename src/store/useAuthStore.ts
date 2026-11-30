import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { STORAGE_KEYS } from '@/src/config';
import { createSeedUsers } from '@/src/data/seed';
import {
  ActiveMode,
  DriverVehicle,
  User,
  UserDocument,
  UserGender,
  UserRoleChoice,
} from '@/src/types';

interface AuthState {
  users: User[];
  currentUserId: string | null;
  activeMode: ActiveMode;
  setActiveMode: (mode: ActiveMode) => void;
  loginWithPhone: (params: {
    phone: string;
    firstName?: string;
    lastName?: string;
    gender?: UserGender;
    roleChoice?: UserRoleChoice;
  }) => User;
  switchDemoUser: (userId: string) => void;
  logout: () => void;
  updateCurrentUserProfile: (patch: Partial<User>) => void;
  updateVehicle: (vehicle: DriverVehicle) => void;
  uploadDocument: (
    docType: UserDocument['type'],
    fileName: string,
    fileDataUrl: string
  ) => void;
  reviewDocument: (
    userId: string,
    docType: UserDocument['type'],
    decision: 'approved' | 'rejected',
    rejectionReason?: string
  ) => void;
  toggleUserSuspension: (userId: string) => void;
  updateUserRating: (userId: string, role: 'driver' | 'passenger', newAvg: number) => void;
  resetUsers: () => void;
}

const defaultDocs = (): UserDocument[] => [
  { type: 'cni', label: "Carte nationale d'identité", status: 'missing' },
  { type: 'permis', label: 'Permis de conduire', status: 'missing' },
  { type: 'carte_grise', label: 'Carte grise du véhicule', status: 'missing' },
  { type: 'photo', label: 'Photo de profil', status: 'missing' },
];

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      users: createSeedUsers(),
      currentUserId: 'usr-demo',
      activeMode: 'passenger',

      setActiveMode: (mode) => set({ activeMode: mode }),

      loginWithPhone: ({ phone, firstName, lastName, gender, roleChoice }) => {
        const normalized = phone.replace(/\s+/g, '');
        const existing = get().users.find(
          (u) => u.phone.replace(/\s+/g, '') === normalized
        );
        if (existing) {
          set({
            currentUserId: existing.id,
            activeMode: existing.roleChoice === 'driver' ? 'driver' : 'passenger',
          });
          return existing;
        }

        const newUser: User = {
          id: `usr-${Date.now()}`,
          firstName: firstName?.trim() || 'Voyageur',
          lastName: lastName?.trim() || 'BOKKO',
          phone,
          gender: gender || 'M',
          roleChoice: roleChoice || 'passenger',
          joinedAt: new Date().toISOString().slice(0, 10),
          isVerifiedDriver: false,
          isSuspended: false,
          passengerRating: 5.0,
          passengerTripsCount: 0,
          driverRating: 0,
          driverTripsCount: 0,
          documents: defaultDocs(),
        };

        set((state) => ({
          users: [...state.users, newUser],
          currentUserId: newUser.id,
          activeMode: newUser.roleChoice === 'driver' ? 'driver' : 'passenger',
        }));
        return newUser;
      },

      switchDemoUser: (userId) => {
        const user = get().users.find((u) => u.id === userId);
        if (!user) return;
        set({
          currentUserId: user.id,
          activeMode: user.roleChoice === 'driver' ? 'driver' : 'passenger',
        });
      },

      logout: () => set({ currentUserId: null, activeMode: 'passenger' }),

      updateCurrentUserProfile: (patch) => {
        const uid = get().currentUserId;
        if (!uid) return;
        set((state) => ({
          users: state.users.map((u) => (u.id === uid ? { ...u, ...patch } : u)),
        }));
      },

      updateVehicle: (vehicle) => {
        const uid = get().currentUserId;
        if (!uid) return;
        set((state) => ({
          users: state.users.map((u) => (u.id === uid ? { ...u, vehicle } : u)),
        }));
      },

      uploadDocument: (docType, fileName, fileDataUrl) => {
        const uid = get().currentUserId;
        if (!uid) return;
        set((state) => ({
          users: state.users.map((u) => {
            if (u.id !== uid) return u;
            const existingDocs = u.documents.length > 0 ? u.documents : defaultDocs();
            const updatedDocs = existingDocs.map((d) =>
              d.type === docType
                ? {
                    ...d,
                    status: 'pending' as const,
                    fileName,
                    fileDataUrl,
                    rejectionReason: undefined,
                    updatedAt: new Date().toISOString().slice(0, 10),
                  }
                : d
            );
            const allApproved = updatedDocs.every((d) => d.status === 'approved');
            return {
              ...u,
              avatarDataUrl: docType === 'photo' ? fileDataUrl : u.avatarDataUrl,
              documents: updatedDocs,
              isVerifiedDriver: allApproved,
            };
          }),
        }));
      },

      reviewDocument: (userId, docType, decision, rejectionReason) => {
        set((state) => ({
          users: state.users.map((u) => {
            if (u.id !== userId) return u;
            const updatedDocs = u.documents.map((d) =>
              d.type === docType
                ? {
                    ...d,
                    status: decision,
                    rejectionReason: decision === 'rejected' ? rejectionReason : undefined,
                    updatedAt: new Date().toISOString().slice(0, 10),
                  }
                : d
            );
            const allApproved =
              updatedDocs.length >= 4 && updatedDocs.every((d) => d.status === 'approved');
            return {
              ...u,
              documents: updatedDocs,
              isVerifiedDriver: allApproved,
            };
          }),
        }));
      },

      toggleUserSuspension: (userId) => {
        set((state) => ({
          users: state.users.map((u) =>
            u.id === userId ? { ...u, isSuspended: !u.isSuspended } : u
          ),
        }));
      },

      updateUserRating: (userId, role, newAvg) => {
        set((state) => ({
          users: state.users.map((u) => {
            if (u.id !== userId) return u;
            return role === 'driver'
              ? { ...u, driverRating: Number(newAvg.toFixed(1)) }
              : { ...u, passengerRating: Number(newAvg.toFixed(1)) };
          }),
        }));
      },

      resetUsers: () =>
        set({
          users: createSeedUsers(),
          currentUserId: 'usr-demo',
          activeMode: 'passenger',
        }),
    }),
    { name: STORAGE_KEYS.AUTH }
  )
);
