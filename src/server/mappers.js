export function mapApplication(row) {
  if (!row) return row;
  return {
    _id: row.id,
    company: row.company,
    position: row.position,
    link: row.link ?? "",
    applicationSource: row.application_source ?? "Other",
    status: row.status,
    bookmarked: row.bookmarked,
    notes: row.notes ?? "",
    startDate: row.start_date,
    statusUpdatedAt: row.status_updated_at,
    userId: row.user_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapAsset(row) {
  if (!row) return row;
  return {
    _id: row.id,
    name: row.name,
    balance: Number(row.balance),
    userId: row.user_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapTransaction(row) {
  if (!row) return row;
  const asset = row.assets || row.asset || null;
  return {
    _id: row.id,
    type: row.type,
    description: row.description ?? "",
    amount: Number(row.amount),
    assetId: asset
      ? {
          _id: asset.id,
          name: asset.name,
          balance: asset.balance == null ? undefined : Number(asset.balance),
          userId: asset.user_id,
        }
      : row.asset_id,
    userId: row.user_id,
    date: row.date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
