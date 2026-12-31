'use client';

import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import { useSession } from 'next-auth/react';
import { erpFetch } from '@/lib/erpFetch';
import { moveStorageKey } from '@/lib/moveStorageKey';

interface FavoriteContextType {
  favorites: Set<string>;
  isLoading: boolean;
  toggleFavorite: (sku: string) => Promise<void>;
  isFavorite: (sku: string) => boolean;
  refreshFavorites: () => Promise<void>;
}

const FavoriteContext = createContext<FavoriteContextType | undefined>(undefined);

// Favorites of a visitor who is not signed in. Only their own taps are written
// here, never an account's list: whoever signs in next is given what is here.
const GUEST_FAVORITES_KEY = 'guest_favorites';

function readGuestFavorites(): Set<string> {
  try {
    const saved = JSON.parse(localStorage.getItem(GUEST_FAVORITES_KEY) || '[]');
    return new Set(Array.isArray(saved) ? saved : []);
  } catch {
    return new Set();
  }
}

export function FavoriteProvider({ children }: { children: ReactNode }) {
  const { data: session } = useSession();
  const email = session?.user?.email;
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(false);
  // Whose list is on screen now, so an answer that arrives late for an
  // account that has since signed out is dropped.
  const currentEmail = useRef(email);

  // Start from the visitor's own list, then the account's when signed in.
  // Runs again when the session ends or changes, so no account's list stays.
  useEffect(() => {
    currentEmail.current = email;
    moveStorageKey('karven_guest_favorites', GUEST_FAVORITES_KEY);
    setFavorites(readGuestFavorites());
    if (email) loadAndMergeFavorites();
  }, [email]);

  const loadAndMergeFavorites = async () => {
    if (!session?.user?.email) return;

    try {
      const userId = (session.user as any)?.id || session.user.email;
      const response = await erpFetch(
        `${process.env.NEXT_PUBLIC_NEJUM_API_URL}/authentication/api/get_user_favorites/${userId}/`
      );

      if (response.ok) {
        const data = await response.json();
        if (currentEmail.current !== email) return;
        const backendSkus = new Set<string>((data.favorites || []).map((fav: any) => fav.product_sku));

        // Merge guest favorites into backend
        const guestOnly: string[] = [];
        readGuestFavorites().forEach(sku => {
          if (!backendSkus.has(sku)) guestOnly.push(sku);
        });

        // Push guest favorites to backend
        for (const sku of guestOnly) {
          try {
            await erpFetch(
              `${process.env.NEXT_PUBLIC_NEJUM_API_URL}/authentication/api/toggle_favorite/${userId}/`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ product_sku: sku }),
              }
            );
            backendSkus.add(sku);
          } catch { /* ignore */ }
        }

        // Clear guest storage after merge
        localStorage.removeItem(GUEST_FAVORITES_KEY);
        if (currentEmail.current === email) setFavorites(backendSkus);
      }
    } catch (error) {
      console.error('[FAVORITES] Error loading:', error);
    }
  };

  const toggleFavorite = async (sku: string) => {
    // Optimistic update
    const newFavorites = email ? new Set(favorites) : readGuestFavorites();
    if (newFavorites.has(sku)) {
      newFavorites.delete(sku);
    } else {
      newFavorites.add(sku);
    }
    setFavorites(newFavorites);

    // Guest: only localStorage
    if (!session?.user?.email) {
      try {
        localStorage.setItem(GUEST_FAVORITES_KEY, JSON.stringify(Array.from(newFavorites)));
      } catch { /* quota */ }
      return;
    }

    // Authenticated: also sync with backend
    try {
      const userId = (session.user as any)?.id || session.user.email;
      const response = await erpFetch(
        `${process.env.NEXT_PUBLIC_NEJUM_API_URL}/authentication/api/toggle_favorite/${userId}/`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ product_sku: sku }),
        }
      );

      if (!response.ok) {
        if (currentEmail.current === email) setFavorites(favorites);
      }
    } catch (error) {
      console.error('[FAVORITES] Error toggling:', error);
      if (currentEmail.current === email) setFavorites(favorites);
    }
  };

  const isFavorite = (sku: string): boolean => {
    return favorites.has(sku);
  };

  const refreshFavorites = async () => {
    if (session?.user?.email) await loadAndMergeFavorites();
  };

  return (
    <FavoriteContext.Provider
      value={{
        favorites,
        isLoading,
        toggleFavorite,
        isFavorite,
        refreshFavorites,
      }}
    >
      {children}
    </FavoriteContext.Provider>
  );
}

export function useFavorites() {
  const context = useContext(FavoriteContext);
  if (context === undefined) {
    throw new Error('useFavorites must be used within a FavoriteProvider');
  }
  return context;
}
