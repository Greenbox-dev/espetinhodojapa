self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate" || !event.request.url.startsWith(self.registration.scope)) return;

  event.respondWith(fetch(event.request).catch(() => new Response(
    '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Espetinho do Japa</title><body style="font:16px system-ui;padding:24px"><h1>Você está sem conexão</h1><p>Conecte-se à internet para acessar o cardápio e os pedidos.</p><a href="">Tentar novamente</a></body></html>',
    { headers: { "Content-Type": "text/html; charset=utf-8" } },
  )));
});
