import { apiFetch } from "@/lib/api/client";

export type FeatureRequest = {
  id: string;
  title: string;
  description: string | null;
  status: "open" | "reviewing" | "done";
  created_at: string | null;
  upvotes: number;
  downvotes: number;
  user_vote: "up" | "down" | null;
};

export type ProductReview = {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string | null;
};

export function getFeatureRequests() {
  return apiFetch<{ feature_requests: FeatureRequest[] }>(
    "/api/feedback/feature-requests",
  );
}

export function submitFeatureRequest(input: {
  title: string;
  description?: string | null;
}) {
  return apiFetch<{ feature_request: FeatureRequest }>(
    "/api/feedback/feature-requests",
    {
      method: "POST",
      body: JSON.stringify(input),
    },
  );
}

export function voteFeatureRequest(
  id: string,
  vote: "up" | "down" | null,
) {
  return apiFetch<{
    user_vote: "up" | "down" | null;
    feature_request: FeatureRequest | null;
  }>(`/api/feedback/feature-requests/${id}/vote`, {
    method: "POST",
    body: JSON.stringify({ vote }),
  });
}

export function getMyReview() {
  return apiFetch<{ review: ProductReview | null }>("/api/feedback/reviews/me");
}

export function submitReview(input: { rating: number; comment?: string | null }) {
  return apiFetch<{ review: ProductReview }>("/api/feedback/reviews", {
    method: "POST",
    body: JSON.stringify(input),
  });
}
