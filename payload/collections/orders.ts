import type { CollectionConfig } from "payload";
import { isAdmin } from "../access";

/** Shop purchases. They hold buyers' names and phone numbers, so admins only. Rows are created
 * by the checkout API, never by hand. */
export const Orders: CollectionConfig = {
  slug: "orders",
  labels: { singular: "Order", plural: "Orders" },
  admin: {
    useAsTitle: "accessId",
    defaultColumns: ["accessId", "name", "phone", "productName", "status", "mode", "createdAt"],
    listSearchableFields: ["phone", "name", "accessId", "razorpayPaymentId"],
    description:
      "To help a buyer who lost their ID, search their phone number and send them the access ID. After refunding in Razorpay, set the status to Refunded.",
  },
  access: {
    read: isAdmin,
    create: () => false,
    update: isAdmin,
    delete: isAdmin,
  },
  fields: [
    { name: "accessId", type: "text", required: true, unique: true, index: true, admin: { readOnly: true } },
    { name: "name", type: "text", required: true },
    { name: "phone", type: "text", required: true, index: true },
    { name: "product", type: "relationship", relationTo: "products", admin: { readOnly: true } },
    { name: "productName", type: "text", required: true, admin: { readOnly: true } },
    { name: "price", label: "Paid (₹)", type: "number", required: true, admin: { readOnly: true } },
    {
      name: "status",
      type: "select",
      required: true,
      defaultValue: "pending",
      options: [
        { label: "Not paid", value: "pending" },
        { label: "Paid", value: "paid" },
        { label: "Refunded", value: "refunded" },
      ],
    },
    {
      name: "mode",
      type: "select",
      required: true,
      options: [
        { label: "Test", value: "test" },
        { label: "Live", value: "live" },
      ],
      admin: { readOnly: true },
    },
    { name: "razorpayOrderId", type: "text", required: true, index: true, admin: { readOnly: true } },
    { name: "razorpayPaymentId", type: "text", admin: { readOnly: true } },
    { name: "paidAt", type: "date", admin: { readOnly: true } },
    {
      // Browsers that may open this purchase without typing the ID (hashes of their cookie).
      name: "devices",
      type: "array",
      admin: { hidden: true },
      fields: [{ name: "tokenHash", type: "text", required: true, index: true }],
    },
  ],
};
