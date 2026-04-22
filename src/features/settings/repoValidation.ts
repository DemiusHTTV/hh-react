export function isValidRepoFullName(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return false;
  const parts = trimmed.split("/");
  if (parts.length !== 2) return false;
  const [owner, repo] = parts.map((p) => p.trim());
  if (!owner || !repo) return false;
  // Conservative: GitHub allows more, but this is enough for UI validation.
  const re = /^[A-Za-z0-9_.-]+$/;
  return re.test(owner) && re.test(repo);
}

