"use client";

import type { ReactNode } from "react";
import { Box, Tabs, type TabsProps } from "@mui/material";
import type { SxProps, Theme } from "@mui/material/styles";

export interface SectionTabsProps extends TabsProps {
  children: ReactNode;
  /** Marge sous la barre d’onglets. */
  marginBottom?: number | string;
  /** Sx additionnels sur l’enveloppe paper. */
  barSx?: SxProps<Theme>;
}

/**
 * Barre d’onglets standard TeamUp : surface paper, bordure légère, rayon carte.
 * Le souligné MUI reste le seul marqueur de l’onglet actif.
 */
export function SectionTabs({
  children,
  marginBottom = 0,
  barSx,
  sx,
  ...tabsProps
}: SectionTabsProps) {
  return (
    <Box
      sx={[
        {
          mb: marginBottom,
          border: 1,
          borderColor: "divider",
          borderRadius: "16px",
          bgcolor: "background.paper",
          px: { xs: 0.5, sm: 1 },
          pt: 0.75,
          overflow: "visible",
        },
        ...(Array.isArray(barSx) ? barSx : barSx ? [barSx] : []),
      ]}
    >
      <Tabs
        textColor="primary"
        indicatorColor="primary"
        {...tabsProps}
        {...(sx ? { sx } : {})}
      >
        {children}
      </Tabs>
    </Box>
  );
}
