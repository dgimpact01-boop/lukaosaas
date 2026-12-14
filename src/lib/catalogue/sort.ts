import { CatalogSortMode, Order, Product } from "@/types";

export function computeProductSalesCounts(orders: Order[]): Map<string, number> {
  const byName = new Map<string, number>();

  for (const order of orders) {
    const st = String(order.deliveryStatus || "").toLowerCase();
    if (st === "annulée" || st === "annulé") continue;

    if (Array.isArray(order.articles) && order.articles.length > 0) {
      for (const art of order.articles) {
        const qty = Math.max(1, Number(art.quantity) || 1);
        const nameKey = String(art.name || "").trim().toLowerCase();
        if (nameKey) {
          byName.set(nameKey, (byName.get(nameKey) || 0) + qty);
        }
      }
    } else if (order.itemsSummary) {
      const cleaned = order.itemsSummary.replace(/^\d+\s*x\s*/i, "").trim().toLowerCase();
      if (cleaned) {
        byName.set(cleaned, (byName.get(cleaned) || 0) + 1);
      }
    }
  }

  return byName;
}

export function getProductSalesCount(
  product: Product,
  salesMap: Map<string, number>
): number {
  return salesMap.get(product.name.trim().toLowerCase()) || 0;
}

export function sortCatalogProducts(
  products: Product[],
  orders: Order[],
  sortMode: CatalogSortMode
): Product[] {
  const list = [...products];

  if (sortMode === "best_sellers") {
    const salesMap = computeProductSalesCounts(orders);
    return list.sort((a, b) => {
      const diff =
        getProductSalesCount(b, salesMap) - getProductSalesCount(a, salesMap);
      if (diff !== 0) return diff;
      return a.name.localeCompare(b.name, "fr", { sensitivity: "base" });
    });
  }

  return list.sort((a, b) =>
    a.name.localeCompare(b.name, "fr", { sensitivity: "base" })
  );
}
