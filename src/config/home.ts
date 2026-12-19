/** Homepage concepts only. Not a template renderer or customer project. */
export const concepts = [
  { id: "forma", brand: "Forma", color: "#354438", photo: "studio" },
  { id: "tavola", brand: "Tavola", color: "#8a452e", photo: "restaurant" },
  { id: "atelier", brand: "Atelier", color: "#68533d", photo: "retail" }
] as const;
export type ConceptId = typeof concepts[number]["id"];
export const industryIds = ["salon", "restaurant", "professional", "photography", "retail", "services"] as const;
export const workflowIds = ["choose", "create", "publish"] as const;
export const faqIds = ["subscription", "managed", "languages", "availability", "extras"] as const;
export const palette = ["#354438", "#8a452e", "#68533d", "#2459e0"] as const;
