import { ChefHat, PackageCheck, Truck, MapPin, CircleCheck, ListOrdered, Flame } from "lucide-react";

export const ORDER_STATUS_ICONS = {
  preparando: ChefHat,
  pronto: PackageCheck,
  a_caminho: Truck,
  chegou: MapPin,
  entregue: CircleCheck,
} as const;

export const QUEUE_STAGE_ICONS = {
  na_fila: ListOrdered,
  em_preparo: Flame,
  pronto: PackageCheck,
  concluido: CircleCheck,
  em_entrega: Truck,
} as const;
