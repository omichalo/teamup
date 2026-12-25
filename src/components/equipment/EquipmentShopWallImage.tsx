"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Box, Skeleton } from "@mui/material";
import {
  shopPhotoContentBox,
  shopPhotoHasLightBackdrop,
  shopWallPhotoTransform,
  type ShopWallPhotoTransform,
} from "@/lib/equipment/shop-photo-frame";

const SAMPLE_SIZE = 48;
const IDLE_FRAME: ShopWallPhotoTransform = {
  scale: 1,
  translateXPct: 0,
  translateYPct: 0,
};

function readWallFrame(
  img: HTMLImageElement,
  tileAspect: number
): { frame: ShopWallPhotoTransform; lightBackdrop: boolean } | null {
  if (!img.naturalWidth || !img.naturalHeight) return null;
  try {
    const canvas = document.createElement("canvas");
    canvas.width = SAMPLE_SIZE;
    canvas.height = SAMPLE_SIZE;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
    const pixels = ctx.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
    return {
      lightBackdrop: shopPhotoHasLightBackdrop(
        pixels.data,
        SAMPLE_SIZE,
        SAMPLE_SIZE
      ),
      frame: shopWallPhotoTransform({
        imageAspect: img.naturalWidth / img.naturalHeight,
        tileAspect,
        box: shopPhotoContentBox(pixels.data, SAMPLE_SIZE, SAMPLE_SIZE),
      }),
    };
  } catch {
    return null;
  }
}

export function EquipmentShopWallImage({
  src,
  alt,
  eager = false,
  zoom = true,
  onFail,
}: {
  src: string;
  alt: string;
  eager?: boolean;
  zoom?: boolean;
  onFail?: (() => void) | undefined;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [lightBackdrop, setLightBackdrop] = useState(false);
  const [frame, setFrame] = useState<ShopWallPhotoTransform>(IDLE_FRAME);

  useEffect(() => {
    setFailed(false);
    setLoaded(false);
    setLightBackdrop(false);
    setFrame(IDLE_FRAME);
  }, [src]);

  const applyImage = useCallback(
    (img: HTMLImageElement) => {
      const tile = wrapRef.current;
      const tileAspect =
        tile && tile.clientHeight > 0 ? tile.clientWidth / tile.clientHeight : 1;
      const next = readWallFrame(img, tileAspect);
      if (next) {
        setFrame(zoom ? next.frame : IDLE_FRAME);
        setLightBackdrop(next.lightBackdrop);
      }
      setLoaded(true);
    },
    [zoom]
  );

  useEffect(() => {
    const img = imgRef.current;
    if (img?.complete && img.naturalWidth > 0) applyImage(img);
    const tile = wrapRef.current;
    if (!tile) return;
    const observer = new ResizeObserver(() => {
      const current = imgRef.current;
      if (current?.complete && current.naturalWidth > 0) applyImage(current);
    });
    observer.observe(tile);
    return () => observer.disconnect();
  }, [applyImage, src]);

  if (failed) return null;

  return (
    <Box ref={wrapRef} sx={{ position: "absolute", inset: zoom ? "8%" : "12%" }}>
      {!loaded ? (
        <Skeleton
          variant="rectangular"
          sx={{ position: "absolute", inset: 0, height: "100%" }}
        />
      ) : null}
      <Box
        component="img"
        ref={imgRef}
        src={src}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        onLoad={(event) => applyImage(event.currentTarget)}
        onError={() => {
          setFailed(true);
          onFail?.();
        }}
        sx={{
          width: "100%",
          height: "100%",
          objectFit: "contain",
          display: "block",
          opacity: loaded ? 1 : 0,
          mixBlendMode: lightBackdrop ? "multiply" : "normal",
          transform: `translate(${frame.translateXPct}%, ${frame.translateYPct}%) scale(${frame.scale})`,
          transformOrigin: "center center",
          transition: "opacity 160ms ease, transform 240ms ease",
        }}
      />
    </Box>
  );
}
