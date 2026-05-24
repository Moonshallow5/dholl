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

function buildResponsesQuery(params = {}) {
  const query = new URLSearchParams();
  const search = String(params.search || "").trim();
  if (search) {
    query.set("search", search);
  }
  if (params.page != null) {
    query.set("page", String(params.page));
  }
  if (params.pageSize != null) {
    query.set("pageSize", String(params.pageSize));
  }
  const qs = query.toString();
  return qs ? `?${qs}` : "";
}

export async function fetchRsvpResponses(token, params = {}) {
  const response = await fetch(
    `${API_BASE_URL}/rsvp/responses${buildResponsesQuery(params)}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }
  const data = await response.json();
  if (Array.isArray(data.responses)) {
    return {
      responses: data.responses,
      total: data.total ?? data.responses.length,
      page: data.page ?? params.page ?? 1,
      pageSize: data.pageSize ?? params.pageSize ?? data.responses.length,
    };
  }
  return {
    responses: [],
    total: 0,
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 10,
  };
}

export async function createRsvpResponse(token, guest) {
  const response = await fetch(`${API_BASE_URL}/rsvp/responses`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ guest }),
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }
  const data = await response.json();
  return Array.isArray(data.responses) ? data.responses : [];
}

export async function updateRsvpResponse(token, guestId, guest) {
  const response = await fetch(`${API_BASE_URL}/rsvp/responses/${guestId}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ guest }),
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }
  const data = await response.json();
  return Array.isArray(data.responses) ? data.responses : [];
}
