export const site = {
  name: "Mercato",
  tagline: "Considered goods for everyday life",
  description:
    "Mercato is a full-stack demo store: a Next.js storefront on a Spring Boot API with JWT auth, row-locked stock, discount codes, payments with refunds and moderated reviews.",
  repoUrl: "https://github.com/akifkeklik/ecommerce-platform",
  apiDocsUrl: "https://ecommerce-backend-api-rxk3.onrender.com/swagger-ui.html",
  demo: { username: "demo", password: "Demo1234!" },
  discountCodes: [
    { code: "WELCOME10", label: "10% off your order" },
    { code: "SAVE25", label: "$25 off orders over $150" },
  ],
} as const;
