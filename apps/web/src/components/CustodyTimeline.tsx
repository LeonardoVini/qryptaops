import { CUSTODY_EVENT_LABEL, type CustodyEvent } from "@qryptaops/shared";
import { CheckCircle2, MapPin, Truck, PackageCheck, Flag } from "lucide-react";

const ICONS = {
  PICKUP: Truck,
  HANDOFF: PackageCheck,
  CHECKPOINT: MapPin,
  DELIVERY: Flag,
};

interface Props {
  events: CustodyEvent[];
}

export function CustodyTimeline({ events }: Props) {
  if (events.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Nenhum evento de custódia registrado ainda.
      </p>
    );
  }

  return (
    <div className="relative space-y-6">
      <div className="absolute left-[15px] top-2 bottom-2 w-px bg-border" />
      {events.map((ev) => {
        const Icon = ICONS[ev.type] ?? CheckCircle2;
        return (
          <div key={ev.id} className="relative flex gap-4 pl-1">
            <div className="z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Icon className="h-4 w-4" />
            </div>
            <div className="flex-1 pb-2">
              <div className="flex items-baseline justify-between">
                <span className="font-medium">
                  {CUSTODY_EVENT_LABEL[ev.type] ?? ev.type}
                </span>
                <span className="text-xs text-muted-foreground">
                  {new Date(ev.createdAt).toLocaleString("pt-BR")}
                </span>
              </div>
              <p className="text-sm text-muted-foreground">{ev.location}</p>
              {ev.driver?.name && (
                <p className="text-xs text-muted-foreground">
                  Motorista: {ev.driver.name}
                </p>
              )}
              {ev.notes && (
                <p className="mt-1 text-xs italic text-muted-foreground">
                  "{ev.notes}"
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
