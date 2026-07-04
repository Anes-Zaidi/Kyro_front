import { apiFetch } from "./client";
import type { LifeArea, Profile } from "./types";

export function getProfile() {
  return apiFetch<{ profile: Profile; life_areas: LifeArea[] }>(
    "/api/profile",
  );
}

export function updateProfile(data: Partial<Profile>) {
  return apiFetch<{ profile: Profile; planningStarted?: boolean }>("/api/profile", {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export type LifeAreaInput = {
  id?: string;
  name: string;
  color?: string | null;
  icon?: string | null;
};

export function createLifeArea(data: LifeAreaInput) {
  return apiFetch<{ life_area: LifeArea }>("/api/profile/life-areas", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function deleteLifeArea(id: string) {
  return apiFetch<void>(`/api/profile/life-areas/${id}`, {
    method: "DELETE",
  });
}
