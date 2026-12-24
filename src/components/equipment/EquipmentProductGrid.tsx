"use client";

import { Box } from "@mui/material";
import type { EquipmentPublicProduct } from "@/lib/equipment/types";
import { EquipmentProductCard } from "./EquipmentProductCard";

export function EquipmentProductGrid({
  products,
}: {
  products: EquipmentPublicProduct[];
}) {
  return (
    <Box
      sx={{
        display: "grid",
        gap: { xs: 1.5, sm: 2 },
        gridTemplateColumns: {
          xs: "repeat(2, minmax(0, 1fr))",
          sm: "repeat(3, minmax(0, 1fr))",
          lg: "repeat(4, minmax(0, 1fr))",
        },
      }}
    >
      {products.map((product) => (
        <EquipmentProductCard key={product.id} product={product} />
      ))}
    </Box>
  );
}
