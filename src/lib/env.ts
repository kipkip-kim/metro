export function getSubwayApiKey(): string | undefined {
  const key = process.env.SUBWAY_API_KEY?.trim();
  return key ? key : undefined;
}

export function hasSubwayApiKey(): boolean {
  return Boolean(getSubwayApiKey());
}

export function getTagoApiKey(): string | undefined {
  const key = process.env.TAGO_API_KEY?.trim();
  return key ? key : undefined;
}

export function hasTagoApiKey(): boolean {
  return Boolean(getTagoApiKey());
}
