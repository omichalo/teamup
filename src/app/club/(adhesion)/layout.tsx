import { AdhesionRouteTransition } from "@/components/club-registration/AdhesionRouteTransition";

export default function AdhesionLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdhesionRouteTransition>{children}</AdhesionRouteTransition>;
}
