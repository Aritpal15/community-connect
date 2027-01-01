export type UserRole = "volunteer" | "organizer" | "admin";
export type OrganizerStatus =
  | "not_applicable"
  | "pending"
  | "verified"
  | "rejected";

export interface User {
  user_id: string;
  email: string;
  full_name: string;
  role: UserRole;
  city: string;
  state: string;
  organization_name: string;
  organizer_status: OrganizerStatus;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Project {
  project_id: string;
  title: string;
  summary: string;
  description: string;
  city: string;
  state: string;
  venue: string;
  cause: string;
  skills: string[];
  date_iso: string;
  time_window: string;
  total_slots: number;
  filled_slots: number;
  open_slots: number;
  featured: boolean;
  status: "published" | "archived";
  moderated_by_admin?: boolean;
  organizer_id: string;
  organizer_name: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectListResponse {
  items: Project[];
  total: number;
  cities: string[];
  states: string[];
  causes: string[];
}

export type ApplicationStatus =
  | "applied"
  | "accepted"
  | "waitlisted"
  | "declined"
  | "withdrawn";

export interface Application {
  application_id: string;
  project_id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  user_city: string;
  project_title: string;
  project_city: string;
  project_state: string;
  project_date_iso: string;
  project_time_window: string;
  organizer_id: string;
  note: string;
  status: ApplicationStatus;
  created_at: string;
  updated_at: string;
}

export interface PendingOrganizer {
  user_id: string;
  email: string;
  full_name: string;
  organization_name: string;
  city: string;
  state: string;
  organizer_status: string;
  created_at: string;
}
