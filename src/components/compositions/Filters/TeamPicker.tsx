"use client";

import React from "react";
import { Tab } from "@mui/material";
import { SectionTabs } from "@/components/ui";

interface TeamPickerProps {
  value: number;
  onChange: (event: React.SyntheticEvent, newValue: number) => void;
  showFemale?: boolean;
  borderColor?: string;
}

export const TeamPicker: React.FC<TeamPickerProps> = ({
  value,
  onChange,
  showFemale = true,
  borderColor = "divider",
}) => {
  if (!showFemale) {
    return null;
  }

  return (
    <SectionTabs
      value={value}
      onChange={onChange}
      aria-label="Sélecteur d'équipe"
      marginBottom={2}
      barSx={{ borderColor }}
    >
      <Tab label="Équipes Masculines" id="compositions-tab-0" />
      <Tab label="Équipes Féminines" id="compositions-tab-1" />
    </SectionTabs>
  );
};
