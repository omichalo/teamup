# Research — equipment-shop-public

## Existing patterns

- Vitrine actuelle protégée : `src/app/club/materiel/**`, `AuthGuard` + `EQUIPMENT_SHOP_ROLES`
- API catalogue : `src/app/api/club/equipment/products/route.ts` (`requireEquipmentShop`)
- Middleware `/club/*` protégé, sauf `/club` et `/club/inscription` : `middleware.ts`
- Retour après connexion : `login?next=` + `validateInternalRedirect`
- Menu TeamUp : `src/components/layout-navigation.tsx`, bandeau `src/components/Layout.tsx`
- Panier local par destinataire : `src/components/equipment/use-equipment-cart.ts`
- Destinataire trop tôt : `EquipmentShopChrome`, `resolveEquipmentBeneficiary`
- Saison : `registrationMatchesActiveSeason`, config `getActiveRegistrationConfig`
- Adhésion aboutie déjà utilisée ailleurs : statuts `paid` / `approved` (analytics)
- Prix publics déjà amorcés sur `feature/shop-public-price` : `src/lib/equipment/public-price.ts`, `EquipmentShopPrice`

## Risks

- Ouvrir `/club/materiel` trop largement exposerait `commandes` et `gestion`
- Le DTO actuel renvoie `partner` et les quantités de stock
- Migration des clés de panier locales
- Éligibilité vérifiée sur le compte, pas sur le destinataire (parent, coach)
- Photos produit aujourd’hui derrière session

## Verdict

**GO**

### Why

Le parcours métier est clair, le paiement / stock / facture restent isolés, et l’ouverture se fait par lecture publique + verrou serveur à la commande. Le middleware et le DTO boutique doivent être resserrés dès le premier lot public.
