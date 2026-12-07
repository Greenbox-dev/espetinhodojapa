export type LocationPoint = { latitude: number; longitude: number };
export type ShippingQuote = {
  status: string;
  fee?: number;
  origins?: { producer_id: string; farm_name: string; distance_km: number; fee: number }[];
};

export const shippingCopy = {
  "pt-br": {
    farm: "Localização da fazenda", delivery: "Local de entrega", locate: "Minha localização",
    unavailable: "Não foi possível obter sua localização.", loading: "Carregando mapa…", retry: "Tentar novamente",
    shipping: "Frete", subtotal: "Produtos", calculating: "Calculando frete…", distance: "Distância estimada",
    rates_pending: "Valores do frete aguardando configuração.", missing_farm_location: "A fazenda ainda não cadastrou sua localização.",
    outside_range: "Ainda não entregamos nesta região", invalid_location: "Selecione um local de entrega válido.",
    missing_product: "Um produto não está mais disponível.", empty_cart: "Seu carrinho está vazio.", error: "Não foi possível calcular o frete.",
    unselected: "Local de entrega não selecionado.",
  },
  "en-us": {
    farm: "Farm location", delivery: "Delivery location", locate: "My location", unavailable: "Could not get your location.",
    loading: "Loading map…", retry: "Try again", shipping: "Shipping", subtotal: "Products", calculating: "Calculating shipping…", distance: "Estimated distance",
    rates_pending: "Shipping rates are awaiting configuration.", missing_farm_location: "The farm has not registered its location yet.",
    outside_range: "Delivery is outside the available shipping bands.", invalid_location: "Select a valid delivery location.",
    missing_product: "A product is no longer available.", empty_cart: "Your cart is empty.", error: "Could not calculate shipping.", unselected: "Delivery location not selected.",
  },
  "es-es": {
    farm: "Ubicación de la finca", delivery: "Lugar de entrega", locate: "Mi ubicación", unavailable: "No se pudo obtener tu ubicación.",
    loading: "Cargando mapa…", retry: "Intentar de nuevo", shipping: "Envío", subtotal: "Productos", calculating: "Calculando envío…", distance: "Distancia estimada",
    rates_pending: "Las tarifas de envío están pendientes de configuración.", missing_farm_location: "La finca aún no ha registrado su ubicación.",
    outside_range: "La entrega está fuera de las franjas disponibles.", invalid_location: "Selecciona un lugar de entrega válido.",
    missing_product: "Un producto ya no está disponible.", empty_cart: "Tu carrito está vacío.", error: "No se pudo calcular el envío.", unselected: "Lugar de entrega no seleccionado.",
  },
};