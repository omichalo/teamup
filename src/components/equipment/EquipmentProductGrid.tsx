"use client";

import { Box } from "@mui/material";
import type { EquipmentPublicProduct } from "@/lib/equipment/types";
import { EquipmentProductCard } from "./EquipmentProductCard";

const HIDDEN_SCROLLBAR_SX = {
  scrollbarWidth: "none",
  msOverflowStyle: "none",
  "&::-webkit-scrollbar": { display: "none", height: 0 },
} as const;

export function EquipmentProductGrid({
  products,
  layout = "grid",
}: {
  products: EquipmentPublicProduct[];
  showFeaturedChip?: boolean;
  layout?: "grid" | "selection";
}) {
  const selection = layout === "selection";
  return (
    <Box
      sx={{
        display: "grid",
        columnGap: { xs: "12px", sm: "16px", md: "20px" },
        rowGap: { xs: "22px", sm: "26px", md: "28px" },
        gridTemplateColumns: selection
          ? "none"
          : {
              xs: "repeat(2, minmax(0, 1fr))",
              sm: "repeat(3, minmax(0, 1fr))",
              lg: "repeat(4, minmax(0, 1fr))",
            },
        gridAutoFlow: selection ? "column" : "row",
        gridAutoColumns: selection
          ? {
              xs: "68vw",
              sm: "38vw",
              md: "calc((100% - 60px) / 4.15)",
            }
          : undefined,
        overflowX: selection ? "auto" : "visible",
        overflowY: selection ? "hidden" : "visible",
        scrollSnapType: selection ? "x mandatory" : undefined,
        scrollPaddingInline: selection ? { xs: 4, md: 0 } : undefined,
        px: selection ? { xs: 0.5, md: 0 } : 0,
        pb: selection ? 0.5 : 0,
        ...(selection ? HIDDEN_SCROLLBAR_SX : {}),
      }}
    >
      {products.map((product) => (
        <Box
          key={product.id}
          sx={selection ? { scrollSnapAlign: "start", minWidth: 0 } : {}}
        >
          <EquipmentProductCard product={product} />
        </Box>
      ))}
    </Box>
  );
}
