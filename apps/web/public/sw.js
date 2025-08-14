// Development-friendly service worker for PWA capabilities
const CACHE_NAME = 'fridge-to-mealprep-v1';

// Install event - cache only essential resources
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Service Worker: Cache opened');
        // Only cache the manifest for now
        return cache.add('/manifest.json');
      })
      .catch((error) => {
        console.log('Service Worker: Cache installation failed:', error);
      })
  );
});

// Fetch event - minimal interference
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  
  // Skip ALL static assets, API calls, and development resources
  if (url.pathname.startsWith('/_next/') || 
      url.pathname.startsWith('/api/') ||
      url.pathname.startsWith('/v1/') ||
      url.pathname.includes('.js') ||
      url.pathname.includes('.css') ||
      url.pathname.includes('.json') ||
      url.pathname.includes('.png') ||
      url.pathname.includes('.ico') ||
      url.pathname.includes('.svg') ||
      url.pathname.includes('.woff') ||
      url.pathname.includes('.woff2') ||
      url.pathname.includes('.ttf') ||
      url.pathname.includes('.eot') ||
      url.hostname !== 'localhost') {
    // Let these requests go to the network without interference
    return;
  }
  
  // Only handle page navigation requests (HTML pages)
  if (event.request.mode === 'navigate' && 
      event.request.method === 'GET' && 
      !url.pathname.includes('.')) {
    
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          // Clone the response before caching
          const responseClone = response.clone();
          
          // Cache successful responses
          if (response.status === 200) {
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseClone);
            });
          }
          
          return response;
        })
        .catch((error) => {
          console.log('Service Worker: Fetch failed, trying cache:', error);
          
          // Try to serve from cache as fallback
          return caches.match(event.request)
            .then((cachedResponse) => {
              if (cachedResponse) {
                return cachedResponse;
              }
              
              // If no cache, return a basic offline page
              return new Response(
                '<html><body><h1>Offline</h1><p>Please check your connection and try again.</p></body></html>',
                { headers: { 'Content-Type': 'text/html' } }
              );
            });
        })
    );
  }
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('Service Worker: Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  
  // Take control immediately
  self.clients.claim();
});
