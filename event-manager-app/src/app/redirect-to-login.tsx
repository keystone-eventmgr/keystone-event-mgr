/**
 * Redirects to login screen - entry point for authenticated apps
 */
import { useEffect } from 'react';
import { router } from 'expo-router';

export default function RedirectToLogin() {
  useEffect(() => {
    router.replace('/login');
  }, []);
  
  return null;
}