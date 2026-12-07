"use client";

import { useState } from "react";
import Button from "@mui/material/Button";
import Collapse from "@mui/material/Collapse";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import FilterListIcon from "@mui/icons-material/FilterList";
import { expenseCategoryLabel } from "@/lib/expenses/categories";
import { expensePayoutMethodLabel } from "@/lib/expenses/payout-labels";
import {
  EXPENSE_CATEGORIES,
  EXPENSE_PAYOUT_METHODS,
} from "@/lib/expenses/types";

/** File d’action trésorier : à valider ou à marquer remboursé. */
export const EXPENSE_ACTION_QUEUE_STATUS = "submitted,approved";

export type ExpenseManageFilterState = {
  statusFilter: string;
  q: string;
  category: string;
  payoutMethod: string;
  from: string;
  to: string;
};

export const INITIAL_EXPENSE_MANAGE_FILTERS: ExpenseManageFilterState = {
  statusFilter: EXPENSE_ACTION_QUEUE_STATUS,
  q: "",
  category: "",
  payoutMethod: "",
  from: "",
  to: "",
};

type Props = {
  value: ExpenseManageFilterState;
  onChange: (patch: Partial<ExpenseManageFilterState>) => void;
};

const STATUS_OPTIONS: { value: string; label: string }[] = [
  {
    value: EXPENSE_ACTION_QUEUE_STATUS,
    label: "À traiter (à valider ou à rembourser)",
  },
  { value: "submitted", label: "Soumises — à valider" },
  { value: "approved", label: "Validées — à rembourser" },
  { value: "rejected", label: "Refusées" },
  { value: "reimbursed", label: "Remboursées" },
  { value: "", label: "Toutes (historique)" },
];

function countActiveFilters(value: ExpenseManageFilterState): number {
  let n = 0;
  if (value.statusFilter !== EXPENSE_ACTION_QUEUE_STATUS) {
    n += 1;
  }
  if (value.q.trim()) {
    n += 1;
  }
  if (value.category) {
    n += 1;
  }
  if (value.payoutMethod) {
    n += 1;
  }
  if (value.from) {
    n += 1;
  }
  if (value.to) {
    n += 1;
  }
  return n;
}

export function ExpenseManageFilters({ value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const activeCount = countActiveFilters(value);

  return (
    <Stack spacing={1.5}>
      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
        <Button
          size="small"
          variant={open ? "contained" : "outlined"}
          startIcon={<FilterListIcon />}
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
        >
          {open ? "Masquer les filtres" : "Filtres"}
          {activeCount > 0 ? ` (${activeCount})` : ""}
        </Button>
        {!open && activeCount > 0 ? (
          <Button
            size="small"
            onClick={() => onChange({ ...INITIAL_EXPENSE_MANAGE_FILTERS })}
          >
            Réinitialiser
          </Button>
        ) : null}
      </Stack>

      <Collapse in={open} unmountOnExit>
        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={1.5}
          useFlexGap
          flexWrap="wrap"
        >
          <FormControl sx={{ minWidth: 280 }}>
            <InputLabel id="status-filter">Statut</InputLabel>
            <Select
              labelId="status-filter"
              label="Statut"
              value={value.statusFilter}
              onChange={(e) => onChange({ statusFilter: e.target.value })}
            >
              {STATUS_OPTIONS.map((option) => (
                <MenuItem key={option.value || "all"} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            label="Recherche"
            value={value.q}
            onChange={(e) => onChange({ q: e.target.value })}
            sx={{ minWidth: 180 }}
            placeholder="Nom, mission…"
          />
          <FormControl sx={{ minWidth: 140 }}>
            <InputLabel id="cat-filter">Catégorie</InputLabel>
            <Select
              labelId="cat-filter"
              label="Catégorie"
              value={value.category}
              onChange={(e) => onChange({ category: e.target.value })}
            >
              <MenuItem value="">Toutes</MenuItem>
              {EXPENSE_CATEGORIES.map((cat) => (
                <MenuItem key={cat} value={cat}>
                  {expenseCategoryLabel(cat)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl sx={{ minWidth: 140 }}>
            <InputLabel id="pay-filter">Mode</InputLabel>
            <Select
              labelId="pay-filter"
              label="Mode"
              value={value.payoutMethod}
              onChange={(e) => onChange({ payoutMethod: e.target.value })}
            >
              <MenuItem value="">Tous</MenuItem>
              {EXPENSE_PAYOUT_METHODS.map((method) => (
                <MenuItem key={method} value={method}>
                  {expensePayoutMethodLabel(method)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            label="Du"
            type="date"
            InputLabelProps={{ shrink: true }}
            value={value.from}
            onChange={(e) => onChange({ from: e.target.value })}
          />
          <TextField
            label="Au"
            type="date"
            InputLabelProps={{ shrink: true }}
            value={value.to}
            onChange={(e) => onChange({ to: e.target.value })}
          />
        </Stack>
      </Collapse>
    </Stack>
  );
}

function appendNonStatusFilters(
  params: URLSearchParams,
  filters: ExpenseManageFilterState
): void {
  if (filters.q.trim()) {
    params.set("q", filters.q.trim());
  }
  if (filters.category) {
    params.set("category", filters.category);
  }
  if (filters.payoutMethod) {
    params.set("payoutMethod", filters.payoutMethod);
  }
  if (filters.from) {
    params.set("from", filters.from);
  }
  if (filters.to) {
    params.set("to", filters.to);
  }
}

export function buildExpenseManageQuery(
  filters: ExpenseManageFilterState
): string {
  const params = new URLSearchParams();
  if (filters.statusFilter) {
    params.set("status", filters.statusFilter);
  }
  appendNonStatusFilters(params, filters);
  return params.toString();
}
