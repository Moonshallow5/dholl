const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api/v1";

async function parseErrorMessage(response) {
  try {
    const data = await response.json();
    return data?.message || response.statusText;
  } catch {
    return response.statusText;
  }
}

export async function fetchRsvpQuestionRows(token) {
  const response = await fetch(`${API_BASE_URL}/rsvp/questions`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }
  const data = await response.json();
  return Array.isArray(data.rows) ? data.rows : [];
}

export async function patchRsvpQuestionRows(token, diff) {
  const response = await fetch(`${API_BASE_URL}/rsvp/questions`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(diff),
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }
  const data = await response.json();
  return Array.isArray(data.rows) ? data.rows : [];
}
