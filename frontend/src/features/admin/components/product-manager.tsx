"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { primaryImage } from "@/features/catalog/lib/images";
import { api, unwrap } from "@/shared/api/client";
import { ApiError, errorMessage } from "@/shared/api/errors";
import type { Category, Product, ProductPage } from "@/shared/api/types";
import { formatMoney } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { Field, Input, Select, Textarea } from "@/shared/ui/form";
import { Card, Skeleton } from "@/shared/ui/primitives";
import { useCreateProduct, useUpdateStock } from "../hooks";

const ADMIN_PRODUCTS_KEY = ["admin", "products"] as const;

/** Mirrors CreateProductRequest's bean validation. */
const schema = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(255),
    sku: z.string().trim().min(1, "SKU is required").max(50),
    price: z.coerce.number<string>().min(0.01, "Price must be greater than 0"),
    compareAtPrice: z.union([z.literal(""), z.coerce.number<string>().min(0)]).optional(),
    stockQuantity: z.coerce.number<string>().int("Whole units only").min(0),
    categoryId: z.string().optional(),
    shortDescription: z.string().trim().max(500).optional(),
    description: z.string().trim().optional(),
    tags: z.string().optional(),
    featured: z.boolean(),
    publish: z.boolean(),
  })
  .refine((v) => v.compareAtPrice === "" || v.compareAtPrice === undefined || v.compareAtPrice > v.price, {
    path: ["compareAtPrice"],
    message: "Should be higher than the price",
  });
type Input = z.input<typeof schema>;
type Output = z.output<typeof schema>;

export function ProductManager() {
  return (
    <div className="grid gap-8 xl:grid-cols-[26rem_1fr]">
      <CreateProduct />
      <StockTable />
    </div>
  );
}

function CreateProduct() {
  const queryClient = useQueryClient();
  const createProduct = useCreateProduct();
  const categories = useQuery({
    queryKey: ["categories"],
    queryFn: () => unwrap<Category[]>(api.GET("/api/v1/categories")),
  });
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<Input, unknown, Output>({
    resolver: zodResolver(schema),
    defaultValues: { featured: false, publish: true, stockQuantity: "10" },
  });

  const onSubmit = handleSubmit((v) =>
    createProduct.mutate(
      {
        publish: v.publish,
        product: {
          name: v.name,
          sku: v.sku,
          price: v.price,
          compareAtPrice: typeof v.compareAtPrice === "number" ? v.compareAtPrice : undefined,
          stockQuantity: v.stockQuantity,
          categoryId: v.categoryId || undefined,
          shortDescription: v.shortDescription || undefined,
          description: v.description || undefined,
          tags: v.tags ? v.tags.split(",").map((t) => t.trim()).filter(Boolean) : undefined,
          featured: v.featured,
          digital: false,
          requiresShipping: true,
        },
      },
      {
        onSuccess: (product) => {
          toast.success(v.publish ? `${product.name} is live` : `${product.name} saved as a draft`);
          reset();
          queryClient.invalidateQueries({ queryKey: ADMIN_PRODUCTS_KEY });
        },
        onError: (error) => {
          if (error instanceof ApiError) {
            for (const [field, message] of Object.entries(error.details)) {
              setError(field as keyof Input, { message });
            }
          }
          toast.error(errorMessage(error));
        },
      },
    ),
  );

  return (
    <Card className="h-fit p-6">
      <h2 className="font-semibold">New product</h2>
      <p className="mt-1 text-sm text-muted">Created as a draft; publish it to put it in the shop.</p>
      <form onSubmit={onSubmit} noValidate className="mt-6 grid gap-4">
        <Field label="Name" error={errors.name?.message}>
          {(p) => <Input {...p} {...register("name")} />}
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="SKU" error={errors.sku?.message}>
            {(p) => <Input {...p} className="font-mono" {...register("sku")} />}
          </Field>
          <Field label="Category" error={errors.categoryId?.message}>
            {(p) => (
              <Select {...p} {...register("categoryId")}>
                <option value="">None</option>
                {categories.data?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Price (USD)" error={errors.price?.message}>
            {(p) => <Input {...p} inputMode="decimal" {...register("price")} />}
          </Field>
          <Field label="Compare at" error={errors.compareAtPrice?.message}>
            {(p) => <Input {...p} inputMode="decimal" placeholder="Optional" {...register("compareAtPrice")} />}
          </Field>
          <Field label="Stock" error={errors.stockQuantity?.message}>
            {(p) => <Input {...p} inputMode="numeric" {...register("stockQuantity")} />}
          </Field>
          <Field label="Tags" error={errors.tags?.message} hint="Comma separated">
            {(p) => <Input {...p} {...register("tags")} />}
          </Field>
        </div>
        <Field label="Short description" error={errors.shortDescription?.message}>
          {(p) => <Input {...p} {...register("shortDescription")} />}
        </Field>
        <Field label="Description" error={errors.description?.message}>
          {(p) => <Textarea {...p} {...register("description")} />}
        </Field>
        <div className="flex flex-wrap gap-5 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" className="size-4 accent-[var(--accent)]" {...register("publish")} /> Publish now
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" className="size-4 accent-[var(--accent)]" {...register("featured")} /> Feature on home page
          </label>
        </div>
        <Button type="submit" loading={createProduct.isPending}>
          Create product
        </Button>
      </form>
    </Card>
  );
}

function StockTable() {
  const products = useQuery({
    queryKey: ADMIN_PRODUCTS_KEY,
    queryFn: () =>
      unwrap<ProductPage>(api.GET("/api/v1/products", { params: { query: { page: 0, size: 100, sortBy: "name", sortDir: "asc" } } })),
  });

  return (
    <Card className="overflow-hidden">
      <div className="border-b p-6">
        <h2 className="font-semibold">Published products</h2>
        <p className="mt-1 text-sm text-muted">Set the units on hand; reserved units are held for open orders.</p>
      </div>
      {products.isPending ? (
        <div className="space-y-3 p-6">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-12" />
          ))}
        </div>
      ) : products.isError ? (
        <p className="p-6 text-sm text-muted">{errorMessage(products.error)}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-surface-muted/60 text-left text-xs text-muted">
              <tr>
                <th className="px-6 py-3 font-medium">Product</th>
                <th className="px-3 py-3 font-medium">Price</th>
                <th className="px-3 py-3 font-medium">Sold</th>
                <th className="px-6 py-3 font-medium">Stock</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {(products.data.content ?? []).map((product) => (
                <StockRow key={product.id} product={product} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function StockRow({ product }: { product: Product }) {
  const [value, setValue] = useState(String(product.stockQuantity ?? 0));
  const updateStock = useUpdateStock();
  const queryClient = useQueryClient();
  const image = primaryImage(product);
  const parsed = Number.parseInt(value, 10);
  const changed = Number.isFinite(parsed) && parsed >= 0 && parsed !== product.stockQuantity;

  return (
    <tr>
      <td className="px-6 py-3">
        <Link href={`/products/${product.slug}`} className="flex items-center gap-3 hover:underline">
          <span className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-surface-muted">
            {image?.url && <Image src={image.url} alt="" fill sizes="40px" className="object-cover" />}
          </span>
          <span className="max-w-56 truncate font-medium">{product.name}</span>
        </Link>
      </td>
      <td className="px-3 py-3 tabular-nums">{formatMoney(product.price)}</td>
      <td className="px-3 py-3 tabular-nums">{product.totalSales ?? 0}</td>
      <td className="px-6 py-3">
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!changed) return;
            updateStock.mutate(
              { productId: product.id!, quantity: parsed },
              {
                onSuccess: () => {
                  toast.success(`Stock for ${product.name} set to ${parsed}`);
                  queryClient.invalidateQueries({ queryKey: ADMIN_PRODUCTS_KEY });
                },
                onError: (error) => toast.error(errorMessage(error)),
              },
            );
          }}
        >
          <Input
            aria-label={`Stock for ${product.name}`}
            inputMode="numeric"
            value={value}
            onChange={(e) => setValue(e.target.value.replace(/[^0-9]/g, ""))}
            className="h-9 w-20 tabular-nums"
          />
          <Button type="submit" size="icon" variant="outline" className="size-9" disabled={!changed} loading={updateStock.isPending} aria-label="Save stock">
            {!updateStock.isPending && <Check />}
          </Button>
        </form>
      </td>
    </tr>
  );
}
