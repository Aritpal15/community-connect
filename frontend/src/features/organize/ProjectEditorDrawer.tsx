"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  HairlineInput,
  HairlineSelect,
  HairlineTextarea,
} from "@/components/HairlineInput";
import { MagneticActionButton } from "@/components/MagneticActionButton";
import { NoticeBanner } from "@/components/NoticeBanner";
import { SlideOverDrawer } from "@/components/SlideOverDrawer";
import { ApiError, apiFetch } from "@/lib/api-client";
import { CAUSES, INDIAN_STATES } from "@/lib/constants";
import type { Project } from "@/lib/types";

interface ProjectEditorDrawerProps {
  open: boolean;
  onClose: () => void;
  project: Project | null;
  defaultCity?: string;
  defaultState?: string;
  onSaved: (saved: Project, mode: "create" | "edit") => void;
}

interface FieldErrors {
  title?: string;
  summary?: string;
  description?: string;
  city?: string;
  state?: string;
  venue?: string;
  cause?: string;
  skills?: string;
  date_iso?: string;
  time_window?: string;
  total_slots?: string;
}

export function ProjectEditorDrawer({
  open,
  onClose,
  project,
  defaultCity = "",
  defaultState = "",
  onSaved,
}: ProjectEditorDrawerProps) {
  const isEdit = Boolean(project);

  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [description, setDescription] = useState("");
  const [city, setCity] = useState("");
  const [stateValue, setStateValue] = useState("");
  const [venue, setVenue] = useState("");
  const [cause, setCause] = useState<string>(CAUSES[0]);
  const [skillsText, setSkillsText] = useState("");
  const [dateIso, setDateIso] = useState("");
  const [timeWindow, setTimeWindow] = useState("");
  const [totalSlots, setTotalSlots] = useState("20");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submitLockRef = useRef(false);
  const sessionRef = useRef(0);

  useEffect(() => {
    sessionRef.current += 1;
    if (!open) return;
    setFieldErrors({});
    setFormError(null);
    if (project) {
      setTitle(project.title);
      setSummary(project.summary);
      setDescription(project.description);
      setCity(project.city);
      setStateValue(project.state);
      setVenue(project.venue);
      setCause(project.cause);
      setSkillsText(project.skills.join(", "));
      setDateIso(project.date_iso);
      setTimeWindow(project.time_window);
      setTotalSlots(String(project.total_slots));
    } else {
      setTitle("");
      setSummary("");
      setDescription("");
      setCity(defaultCity);
      setStateValue(defaultState);
      setVenue("");
      setCause(CAUSES[0]);
      setSkillsText("");
      setDateIso("");
      setTimeWindow("07:30 – 10:00 IST");
      setTotalSlots("20");
    }
  }, [open, project, defaultCity, defaultState]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitLockRef.current) return;
    setFormError(null);

    const parsedSkills = skillsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedSlotsRaw = totalSlots.trim();
    const parsedSlots = Number(parsedSlotsRaw);
    const isValidDate = (() => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) return false;
      const [y, m, d] = dateIso.split("-").map(Number);
      const dt = new Date(Date.UTC(y, m - 1, d));
      return (
        dt.getUTCFullYear() === y &&
        dt.getUTCMonth() === m - 1 &&
        dt.getUTCDate() === d
      );
    })();

    const errors: FieldErrors = {
      title:
        title.trim().length < 4
          ? "Enter a title of at least 4 characters."
          : undefined,
      summary:
        summary.trim().length < 10
          ? "Write a summary of at least 10 characters."
          : undefined,
      description:
        description.trim().length < 20
          ? "Write a full description of at least 20 characters."
          : undefined,
      city: city.trim().length < 2 ? "Enter a city." : undefined,
      state: !stateValue ? "Select a state or union territory." : undefined,
      venue: venue.trim().length < 3 ? "Enter a venue address." : undefined,
      cause: !cause ? "Select a cause." : undefined,
      skills:
        parsedSkills.length < 1
          ? "Include at least one skill tag."
          : parsedSkills.length > 6
            ? "Use at most 6 skill tags."
            : parsedSkills.some((s) => s.length > 40)
              ? "Each skill tag must be 40 characters or fewer."
              : undefined,
      date_iso: !isValidDate
        ? "Choose a valid calendar date (YYYY-MM-DD)."
        : undefined,
      time_window:
        timeWindow.trim().length < 4
          ? "Enter a schedule time window."
          : undefined,
      total_slots:
        !parsedSlotsRaw ||
        !Number.isInteger(parsedSlots) ||
        parsedSlots < 1 ||
        parsedSlots > 500
          ? "Seats must be a whole number between 1 and 500."
          : project && parsedSlots < project.filled_slots
            ? `Cannot reduce below ${project.filled_slots} filled seats.`
            : undefined,
    };

    setFieldErrors(errors);
    if (Object.values(errors).some(Boolean)) {
      return;
    }

    const body = {
      title: title.trim(),
      summary: summary.trim(),
      description: description.trim(),
      city: city.trim(),
      state: stateValue,
      venue: venue.trim(),
      cause,
      skills: parsedSkills,
      date_iso: dateIso,
      time_window: timeWindow.trim(),
      total_slots: parsedSlots,
    };

    const activeSession = sessionRef.current;
    submitLockRef.current = true;
    setSubmitting(true);
    try {
      const saved = project
        ? await apiFetch<Project>(
            `/api/projects/${encodeURIComponent(project.project_id)}`,
            {
              method: "PATCH",
              body: JSON.stringify(body),
            }
          )
        : await apiFetch<Project>("/api/projects", {
            method: "POST",
            body: JSON.stringify(body),
          });
      onSaved(saved, isEdit ? "edit" : "create");
      if (sessionRef.current === activeSession) {
        onClose();
      }
    } catch (error) {
      if (sessionRef.current === activeSession) {
        if (error instanceof ApiError) {
          setFormError(error.detail);
        } else {
          setFormError("Could not save drive. Please try again.");
        }
      }
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <SlideOverDrawer
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit volunteer drive" : "Publish a new drive"}
      subtitle={
        isEdit
          ? "Updates appear immediately on the public directory."
          : "Published drives appear immediately under your verified organization."
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {formError && <NoticeBanner tone="error" message={formError} />}

        <HairlineInput
          label="Title"
          name="title"
          maxLength={120}
          placeholder="Lalbagh Lake Cleanup"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          error={fieldErrors.title}
          required
        />

        <HairlineTextarea
          label="Short summary"
          name="summary"
          rows={2}
          maxLength={240}
          placeholder="Brief overview shown on project directory cards."
          hint={`${summary.length} / 240 characters`}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          error={fieldErrors.summary}
          required
        />

        <HairlineTextarea
          label="Full description"
          name="description"
          rows={5}
          maxLength={3000}
          placeholder="Meeting point, what volunteers should bring, and planned tasks."
          hint={`${description.length} / 3000 characters`}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          error={fieldErrors.description}
          required
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <HairlineInput
            label="City"
            name="city"
            maxLength={80}
            value={city}
            onChange={(e) => setCity(e.target.value)}
            error={fieldErrors.city}
            required
          />

          <HairlineSelect
            label="State"
            name="state"
            value={stateValue}
            onChange={(e) => setStateValue(e.target.value)}
            error={fieldErrors.state}
            required
          >
            <option value="">Select state</option>
            {INDIAN_STATES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </HairlineSelect>
        </div>

        <HairlineInput
          label="Venue"
          name="venue"
          maxLength={160}
          placeholder="West Gate near Glass House"
          value={venue}
          onChange={(e) => setVenue(e.target.value)}
          error={fieldErrors.venue}
          required
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <HairlineSelect
            label="Cause"
            name="cause"
            value={cause}
            onChange={(e) => setCause(e.target.value)}
            error={fieldErrors.cause}
            required
          >
            {CAUSES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </HairlineSelect>

          <HairlineInput
            label="Total seats"
            name="total_slots"
            type="number"
            min={project ? Math.max(1, project.filled_slots) : 1}
            max={500}
            hint={
              project
                ? `${project.filled_slots} seats currently filled.`
                : "1 to 500 volunteers"
            }
            value={totalSlots}
            onChange={(e) => setTotalSlots(e.target.value)}
            error={fieldErrors.total_slots}
            required
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <HairlineInput
            label="Date"
            name="date_iso"
            type="date"
            value={dateIso}
            onChange={(e) => setDateIso(e.target.value)}
            error={fieldErrors.date_iso}
            required
          />

          <HairlineInput
            label="Time window"
            name="time_window"
            maxLength={60}
            placeholder="07:30 – 10:00 IST"
            value={timeWindow}
            onChange={(e) => setTimeWindow(e.target.value)}
            error={fieldErrors.time_window}
            required
          />
        </div>

        <HairlineInput
          label="Skill tags"
          name="skills"
          placeholder="Sorting, First Aid, Kannada"
          hint="Separate 1 to 6 tags with commas."
          value={skillsText}
          onChange={(e) => setSkillsText(e.target.value)}
          error={fieldErrors.skills}
          required
        />

        <div className="flex flex-wrap items-center gap-3 border-t border-hairline pt-5">
          <MagneticActionButton
            type="submit"
            variant="primary"
            disabled={submitting}
          >
            {submitting
              ? "Saving..."
              : isEdit
                ? "Save drive changes"
                : "Publish drive"}
          </MagneticActionButton>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="inline-flex min-h-[44px] cursor-pointer items-center rounded-[2px] border border-hairline bg-card px-4 text-sm text-prussian hover:border-prussian"
          >
            Cancel
          </button>
        </div>
      </form>
    </SlideOverDrawer>
  );
}
