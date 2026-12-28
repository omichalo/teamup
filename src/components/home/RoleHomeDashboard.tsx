"use client";

import { Box } from "@mui/material";
import { useMemo } from "react";
import { useEquipmentReleaseMode } from "@/components/equipment/EquipmentReleaseModeProvider";
import { equipmentLinkVisible } from "@/lib/equipment/release-mode";
import { useAuth } from "@/hooks/useAuth";
import { buildRoleHomeContent } from "@/lib/navigation/home-content";
import { HomeHeroBanner } from "@/components/home/HomeHeroBanner";
import { HomeSectionGrid } from "@/components/home/HomeSectionGrid";

export function RoleHomeDashboard() {
  const { user } = useAuth();
  const equipmentMode = useEquipmentReleaseMode();
  const content = useMemo(
    () => (user ? buildRoleHomeContent(user.role) : null),
    [user]
  );

  if (!content) {
    return null;
  }

  const sections = content.sections.map(section => ({
    ...section,
    description: equipmentMode !== "open" && /matériel|commande|boutique/i.test(section.description) ? "Services et vie du club." : section.description,
    items: section.items.filter(item => equipmentLinkVisible(item.href, equipmentMode, user?.role)),
  })).filter(section => section.items.length > 0);
  return (
    <Box sx={{ px: { xs: 2, sm: 3, md: 4 }, py: { xs: 3, sm: 4 } }}>
      <HomeHeroBanner
        eyebrow={content.eyebrow}
        title={content.title}
        subtitle={equipmentMode !== "open" && /matériel|commande|boutique/i.test(content.subtitle) ? "Retrouvez vos démarches et les services du club." : content.subtitle}
      />
      <HomeSectionGrid sections={sections} />
    </Box>
  );
}
