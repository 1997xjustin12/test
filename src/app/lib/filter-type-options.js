/**
 * The filter sets a listing page can use (its `filter_type`), grouped for the
 * admin dropdowns. Shared by the menu builder and the collection editor so
 * both offer the same choices. The keys themselves live in filter-helper.js
 * (filter_types); a value here must be one of them.
 */
/**
 * Grouped only for scanning in the dropdown — the stored value is still
 * `label.replaceAll(" ", "-").toLowerCase()`, unchanged from the pill version.
 */
export const FILTER_TYPE_GROUPS = [
  {
    group: "Grills",
    items: [
      "Grills",
      "Built-In-Grills",
      "Built-In-Grills-x-Brands",
      "Freestanding-Grills",
      "Freestanding-Grills-x-Brands",
    ],
  },
  {
    group: "Fireplaces",
    items: [
      "Fireplaces",
      "Gas-Fireplaces",
      "Electric-Fireplaces",
      "Shop-All-Fireplaces",
    ],
  },
  { group: "Firepits", items: ["Firepits"] },
  {
    group: "Patio Heaters",
    items: ["Patio-Heaters", "Gas-Patio-Heaters", "Electric-Patio-Heaters"],
  },
  {
    group: "Refrigeration",
    items: [
      "Refrigerators",
      "Compact-Refrigerators",
      "Outdoor-Beverage-Refrigerators",
      "Outdoor-Ice-Makers",
      "Outdoor-Wine-Coolers",
      "Outdoor-Kegerators",
      "Outdoor-Compact-Freezers",
    ],
  },
  {
    group: "Storage",
    items: [
      "Storage",
      "Access-Doors",
      "Storage-Drawers",
      "Door-and-Drawer-Combos",
      "Storage-Pantries",
      "Trash-Bins",
      "Ice-Bins-and-Storage",
      "Propane-Tank-Bins",
      "Paper-Towel-Bins",
      "Warming-Drawers",
      "Spice-Racks",
    ],
  },
  { group: "Other", items: ["Open-box"] },
];

export const FILTER_TYPE_OPTIONS = FILTER_TYPE_GROUPS.flatMap(({ group, items }) =>
  items.map((label) => ({
    group,
    label,
    value: label.replaceAll(" ", "-").toLowerCase(),
  })),
);
