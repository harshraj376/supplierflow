// One "delayed" rule for the AI chat and the dashboard
export const isOverdueDelivery = (delivery) => {
  if (!delivery || delivery.status === "Delivered") return false;
  if (delivery.status === "Delayed") return true;
  if (!delivery.expectedDate) return false;

  const due = new Date(delivery.expectedDate);
  const now = new Date();

  return (
    Date.UTC(due.getUTCFullYear(), due.getUTCMonth(), due.getUTCDate()) <
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  );
};