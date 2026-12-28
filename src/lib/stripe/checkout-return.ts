const EQUIPMENT_ORDER_RETURN = /^\/club\/materiel\/commandes\/[^/]+$/;

/**
 * Retour navigateur depuis Stripe Checkout.
 * Le cookie `__session` est `SameSite=Strict` hors développement : il n’est
 * pas envoyé sur cette navigation cross-site. La page doit quand même
 * s’afficher ; les appels suivants, same-site, renvoient le cookie.
 */
export function isStripeCheckoutReturn(
  pathname: string,
  payment: string | null
): boolean {
  if (payment !== "success" && payment !== "cancelled") {
    return false;
  }
  return (
    pathname === "/club/mes-inscriptions" ||
    EQUIPMENT_ORDER_RETURN.test(pathname)
  );
}
