export function pagination(params: URLSearchParams) {
  const limit = params.get('limit') ?? '50';
  const page = params.get('page') ?? '1';
  if (!/^[1-9]\d*$/.test(limit) || !/^[1-9]\d*$/.test(page)) return null;
  const take = Number(limit), pageNumber = Number(page);
  const skip = (pageNumber - 1) * take;
  if (!Number.isSafeInteger(skip) || take > 100 || skip > 100000) return null;
  return { take, skip };
}
