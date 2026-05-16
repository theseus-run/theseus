export const nextLink = (linkHeader: string | undefined): string | undefined => {
  if (linkHeader === undefined) return undefined;
  for (const part of linkHeader.split(",")) {
    const [urlPart, ...parameterParts] = part.trim().split(";");
    const rel = parameterParts.find((parameter) => parameter.trim() === 'rel="next"');
    if (rel === undefined || urlPart === undefined) continue;
    const match = urlPart.trim().match(/^<(.+)>$/);
    if (match?.[1] !== undefined) return match[1];
  }
  return undefined;
};
