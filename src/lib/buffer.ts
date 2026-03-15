export interface BufferProfile {
  id: string;
  name: string;
  service: string;
  formatted_username: string;
}

export interface BufferUpdate {
  profile_ids: string[];
  text: string;
  scheduled_at: string;
  media?: {
    photo?: string;
    link?: string;
  };
}

export async function getBufferProfiles(accessToken: string): Promise<BufferProfile[]> {
  const response = await fetch("https://api.bufferapp.com/1/profiles.json", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch Buffer profiles");
  }

  return response.json();
}

export async function scheduleBufferPost(
  accessToken: string,
  update: BufferUpdate
): Promise<{ id: string; success: boolean }> {
  const params = new URLSearchParams();
  update.profile_ids.forEach((id) => params.append("profile_ids[]", id));
  params.append("text", update.text);
  params.append("scheduled_at", update.scheduled_at);

  if (update.media?.photo) {
    params.append("media[photo]", update.media.photo);
  }

  const response = await fetch("https://api.bufferapp.com/1/updates/create.json", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Buffer API error: ${error}`);
  }

  const data = await response.json();
  return { id: data.updates?.[0]?.id || "", success: true };
}
