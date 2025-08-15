'use client';

/**
 * This code executes when the user opens the root URL.
 * It checks if the user is logged in and redirects them to the latest chat session
 * or to the login page if they are not logged in.
 */

import { useEffect } from 'react';
import { jwtDecode } from "jwt-decode"
import { redirectToLatestSession } from '@/utils/sessionUtils';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter(); 
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (token) {
        try {
            const decodedToken = jwtDecode<{ username: string }>(token);
            if (decodedToken && decodedToken.username) {
              console.log(`[MONITOR] User ${decodedToken.username} is logged in`);
              redirectToLatestSession(router);
            }
        } catch (err) {
            console.error('Invalid token:', err);
            localStorage.removeItem('authToken');
            router.push('/login');
        }
    } else {
      console.error('No token found');
      router.push('/login');
    }
  }, []);
}
