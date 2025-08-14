"use client";

import { useEffect } from "react";

export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      // Check if we're in development mode
      const isDevelopment = process.env.NODE_ENV === "development" || 
                           window.location.hostname === "localhost";
      
      if (isDevelopment) {
        console.log("Development mode: Unregistering service worker to prevent conflicts");
        // In development, unregister service workers to prevent conflicts
        navigator.serviceWorker.getRegistrations().then((registrations) => {
          for (const registration of registrations) {
            registration.unregister();
            console.log("Service worker unregistered for development");
          }
        });
        return;
      }

      // Production mode: Register service worker
      navigator.serviceWorker
        .register("/sw.js")
        .then((registration) => {
          console.log("Service Worker registered successfully:", registration);
          
          // Handle updates
          registration.addEventListener("updatefound", () => {
            const newWorker = registration.installing;
            if (newWorker) {
              newWorker.addEventListener("statechange", () => {
                if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
                  console.log("New service worker available, refreshing page...");
                  window.location.reload();
                }
              });
            }
          });
        })
        .catch((registrationError) => {
          console.error("Service Worker registration failed:", registrationError);
        });
    }
  }, []);

  return null;
}
