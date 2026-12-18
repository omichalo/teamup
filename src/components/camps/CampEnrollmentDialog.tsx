"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Button,
  Chip,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
} from "@mui/material";
import { ResponsiveDialog } from "@/components/ui";
import { toFrenchPhoneMaskedDisplay } from "@/lib/club-registration/phone-fr";
import { filterMemberCatalog } from "@/lib/camps/member-catalog-filter";
import {
  personFieldErrorsFromZodFlatten,
  type CampPersonFieldErrors,
} from "@/lib/camps/format-validation-errors";
import { campPersonSchema } from "@/lib/camps/schema";
import type { CampEnrollment, CampMemberSearchHit, CampSession } from "@/lib/camps/types";
import {
  CampApiError,
  createCampEnrollment,
  fetchCampMemberCatalog,
  patchCampEnrollment,
} from "./camp-api";
import { CampEnrollmentMemberSearch } from "./CampEnrollmentMemberSearch";
import {
  CampEnrollmentPersonFields,
  type CampEnrollmentPersonDraft,
} from "./CampEnrollmentPersonFields";
import { CampEnrollmentSessionPicker } from "./CampEnrollmentSessionPicker";

type Mode = "member" | "external";

type Props = {
  open: boolean;
  onClose: () => void;
  stageId: string;
  sessions: CampSession[];
  enrollment?: CampEnrollment | null;
  /** Pré-sélection à la création (ex. créneau courant depuis le pointage). */
  initialSelectAllSessions?: boolean;
  initialSessionIds?: string[];
  onSaved: () => Promise<void>;
};

const emptyPerson: CampEnrollmentPersonDraft = {
  firstName: "",
  lastName: "",
  birthDate: "",
  phone: "",
  email: "",
};

const PERSON_FIELD_ORDER = [
  "firstName",
  "lastName",
  "birthDate",
  "phone",
  "email",
] as const;

export function CampEnrollmentDialog({
  open,
  onClose,
  stageId,
  sessions,
  enrollment,
  initialSelectAllSessions,
  initialSessionIds,
  onSaved,
}: Props) {
  const isEdit = Boolean(enrollment);
  const [mode, setMode] = useState<Mode>("member");
  const [query, setQuery] = useState("");
  const [catalog, setCatalog] = useState<CampMemberSearchHit[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [selectedMember, setSelectedMember] = useState<CampMemberSearchHit | null>(
    null
  );
  const [person, setPerson] = useState(emptyPerson);
  const [selectAllSessions, setSelectAllSessions] = useState(true);
  const [sessionIds, setSessionIds] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<CampPersonFieldErrors>({});
  const [saving, setSaving] = useState(false);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const catalogLoadedForStage = useRef<string | null>(null);

  const clearFieldError = (key: keyof CampPersonFieldErrors) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const resetMessages = () => {
    setFormError(null);
    setSessionError(null);
    setFieldErrors({});
  };

  useEffect(() => {
    if (!open) return;
    resetMessages();
    if (enrollment) {
      setMode(enrollment.kind);
      setPerson({
        firstName: enrollment.person.firstName,
        lastName: enrollment.person.lastName,
        birthDate: enrollment.person.birthDate,
        phone: toFrenchPhoneMaskedDisplay(enrollment.person.phone),
        email: enrollment.person.email,
      });
      setSelectAllSessions(enrollment.selectAllSessions);
      setSessionIds(enrollment.sessionIds);
      setSelectedMember(null);
      setQuery("");
    } else {
      setMode("member");
      setPerson(emptyPerson);
      const preferPartial =
        initialSelectAllSessions === false &&
        Array.isArray(initialSessionIds) &&
        initialSessionIds.length > 0;
      if (preferPartial) {
        const allowed = new Set(sessions.map((s) => s.id));
        const picked = initialSessionIds.filter((id) => allowed.has(id));
        setSelectAllSessions(false);
        setSessionIds(picked.length > 0 ? picked : sessions.map((s) => s.id));
      } else {
        setSelectAllSessions(true);
        setSessionIds(sessions.map((s) => s.id));
      }
      setSelectedMember(null);
      setQuery("");
    }
  }, [open, enrollment, sessions, initialSelectAllSessions, initialSessionIds]);

  useEffect(() => {
    if (!open || isEdit || mode !== "member") return;
    if (catalogLoadedForStage.current === stageId && catalog.length > 0) return;

    let cancelled = false;
    setCatalogLoading(true);
    void fetchCampMemberCatalog(stageId)
      .then((members) => {
        if (cancelled) return;
        setCatalog(members);
        catalogLoadedForStage.current = stageId;
      })
      .catch((err) => {
        if (cancelled) return;
        setFormError(
          err instanceof Error ? err.message : "Chargement des adhérents impossible"
        );
      })
      .finally(() => {
        if (!cancelled) setCatalogLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, isEdit, mode, stageId, catalog.length]);

  const hits = useMemo(
    () => filterMemberCatalog(catalog, query),
    [catalog, query]
  );

  const toggleSession = (id: string) => {
    setSessionError(null);
    setSessionIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const focusFirstInvalidField = (errors: CampPersonFieldErrors) => {
    const first = PERSON_FIELD_ORDER.find((key) => errors[key]);
    if (!first || !contentRef.current) return;
    const input = contentRef.current.querySelector<HTMLElement>(
      `input[name="${first}"]`
    );
    input?.focus?.();
  };

  const handleSave = async () => {
    setSaving(true);
    resetMessages();
    try {
      if (!selectAllSessions && sessionIds.length === 0) {
        setSessionError("Sélectionnez au moins un créneau");
        return;
      }

      const sessionPayload = selectAllSessions
        ? { selectAllSessions: true as const }
        : { selectAllSessions: false as const, sessionIds };

      // Civilité obligatoire uniquement pour les extérieurs (création ou édition).
      const needsPersonForm =
        (isEdit && enrollment?.kind === "external") ||
        (!isEdit && mode === "external");

      if (needsPersonForm) {
        const parsedPerson = campPersonSchema.safeParse({
          firstName: person.firstName.trim(),
          lastName: person.lastName.trim(),
          birthDate: person.birthDate,
          phone: person.phone,
          email: person.email.trim(),
        });
        if (!parsedPerson.success) {
          const perField = personFieldErrorsFromZodFlatten({
            issues: parsedPerson.error.issues,
          });
          setFieldErrors(perField);
          window.setTimeout(() => focusFirstInvalidField(perField), 0);
          return;
        }

        if (isEdit && enrollment) {
          await patchCampEnrollment(enrollment.id, {
            person: parsedPerson.data,
            ...sessionPayload,
          });
        } else {
          await createCampEnrollment(stageId, {
            kind: "external",
            person: parsedPerson.data,
            ...sessionPayload,
          });
        }
      } else if (isEdit && enrollment) {
        await patchCampEnrollment(enrollment.id, sessionPayload);
      } else {
        if (!selectedMember) {
          setFormError("Choisissez un adhérent dans la liste");
          return;
        }
        await createCampEnrollment(stageId, {
          kind: "member",
          registrationId: selectedMember.registrationId,
          ...sessionPayload,
        });
      }
      await onSaved();
      onClose();
    } catch (err) {
      if (err instanceof CampApiError) {
        const perField = personFieldErrorsFromZodFlatten(err.details);
        setFieldErrors(perField);
        if (Object.keys(perField).length === 0) {
          setFormError(err.message);
        } else {
          window.setTimeout(() => focusFirstInvalidField(perField), 0);
        }
      } else {
        setFormError(
          err instanceof Error ? err.message : "Enregistrement impossible"
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const showPersonFields =
    (isEdit && enrollment?.kind === "external") ||
    (!isEdit && mode === "external");

  return (
    <ResponsiveDialog
      open={open}
      onClose={() => !saving && onClose()}
      fullWidth
      maxWidth="sm"
    >
      <DialogTitle>
        {isEdit ? "Modifier l'inscription" : "Inscrire un participant"}
      </DialogTitle>
      <DialogContent ref={contentRef} dividers>
        <Stack spacing={2.5} sx={{ pt: 0.5 }}>
          {formError ? <Alert severity="error">{formError}</Alert> : null}

          {!isEdit ? (
            <ToggleButtonGroup
              exclusive
              fullWidth
              size="small"
              value={mode}
              onChange={(_e, value: Mode | null) => {
                if (!value) return;
                setMode(value);
                resetMessages();
                setSelectedMember(null);
                setPerson(emptyPerson);
                setQuery("");
              }}
              aria-label="Type de participant"
            >
              <ToggleButton value="member">Adhérent</ToggleButton>
              <ToggleButton value="external">Extérieur</ToggleButton>
            </ToggleButtonGroup>
          ) : (
            <Chip
              size="small"
              label={enrollment?.kind === "member" ? "Adhérent" : "Extérieur"}
              sx={{ alignSelf: "flex-start" }}
            />
          )}

          {!isEdit && mode === "member" ? (
            <CampEnrollmentMemberSearch
              query={query}
              catalogLoading={catalogLoading}
              hits={hits}
              selectedMember={selectedMember}
              onQueryChange={(value) => {
                setFormError(null);
                setQuery(value);
              }}
              onSelect={(hit) => {
                setFormError(null);
                setSelectedMember(hit);
                setQuery("");
              }}
              onClear={() => {
                setSelectedMember(null);
                setQuery("");
              }}
            />
          ) : null}

          {isEdit && enrollment?.kind === "member" ? (
            <Alert severity="info">
              {enrollment.person.firstName} {enrollment.person.lastName} — les
              créneaux peuvent être ajustés ci-dessous.
            </Alert>
          ) : null}

          {showPersonFields ? (
            <CampEnrollmentPersonFields
              person={person}
              fieldErrors={fieldErrors}
              onChange={setPerson}
              onClearError={clearFieldError}
              autoFocusFirst={!isEdit && mode === "external"}
            />
          ) : null}

          <CampEnrollmentSessionPicker
            sessions={sessions}
            selectAllSessions={selectAllSessions}
            sessionIds={sessionIds}
            error={sessionError}
            onSelectAllChange={(selectAll) => {
              setSessionError(null);
              setSelectAllSessions(selectAll);
              if (selectAll) setSessionIds(sessions.map((s) => s.id));
            }}
            onToggleSession={toggleSession}
          />
        </Stack>
      </DialogContent>
      <DialogActions
        sx={{
          flexDirection: { xs: "column-reverse", sm: "row" },
          alignItems: { xs: "stretch", sm: "center" },
          gap: 1,
          px: 3,
          pb: 2,
        }}
      >
        <Button onClick={onClose} disabled={saving}>
          Annuler
        </Button>
        <Button
          variant="contained"
          onClick={() => void handleSave()}
          disabled={saving}
        >
          Enregistrer
        </Button>
      </DialogActions>
    </ResponsiveDialog>
  );
}
