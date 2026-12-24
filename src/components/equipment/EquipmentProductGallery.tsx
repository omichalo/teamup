"use client";

import { useState } from "react";
import { Box, Button, Stack } from "@mui/material";
import type { EquipmentPublicProduct } from "@/lib/equipment/types";
import { EquipmentProductVisual } from "./EquipmentProductVisual";

export function EquipmentProductGallery({
  product,
}: {
  product: EquipmentPublicProduct;
}) {
  const urls = product.imageUrls.length > 0 ? product.imageUrls : [];
  const [active, setActive] = useState(0);
  const current = urls[active] ?? product.imageUrl;

  return (
    <Stack spacing={1.5}>
      <Box
        sx={{
          overflow: "hidden",
          borderRadius: 2,
          border: 1,
          borderColor: "divider",
          bgcolor: "background.paper",
        }}
      >
        <EquipmentProductVisual
          category={product.category}
          categoryLabel={product.categoryLabel}
          imageUrl={current}
          name={product.name}
          size="detail"
        />
      </Box>
      {urls.length > 1 ? (
        <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
          {urls.map((url, index) => (
            <Button
              key={url}
              onClick={() => setActive(index)}
              aria-label={`Photo ${index + 1} sur ${urls.length}`}
              aria-pressed={index === active}
              sx={{
                minWidth: 72,
                width: 72,
                height: 72,
                p: 0,
                border: 2,
                borderColor: index === active ? "primary.main" : "divider",
                borderRadius: 1.5,
                overflow: "hidden",
                bgcolor: "background.paper",
              }}
            >
              <EquipmentProductVisual
                category={product.category}
                categoryLabel={product.categoryLabel}
                imageUrl={url}
                name={`${product.name} ${index + 1}`}
                size="thumb"
                height={68}
              />
            </Button>
          ))}
        </Stack>
      ) : null}
    </Stack>
  );
}
